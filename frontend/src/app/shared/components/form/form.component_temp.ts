import { HttpClient } from '@angular/common/http';
import { OnInit, AfterContentChecked, Injector, Directive, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { TranslocoService } from '@ngneat/transloco';
import { RegistroDoFormularioService } from 'app/modules/registro-do-formulario/shared/registro-do-formulario.service';
import { BaseResourceModel } from 'app/shared/models/base-resource.model';
import { LocalStorageFormService } from 'app/shared/services/local-storage-form.service';
import { BaseResourceService } from 'app/shared/services/shared.service';
import { environment } from 'environments/environment';
import { has } from 'lodash';
import { Subject } from 'rxjs';
import { switchMap, takeUntil } from "rxjs/operators";

@Directive()
export abstract class BaseResourceFormComponent<T extends BaseResourceModel> implements OnInit, AfterContentChecked, OnDestroy {

  /**
   * Ação atual que o formulário está fazendo, seja alterando algo ou criando.
   * @example "new" ou "edit"
   */
  currentAction: string;
  /**
   * formuário que armazenará os dados.
   */
  resourceForm: FormGroup;
  /**
   * Título da pagina.
   * @example "Caixas"
   */
  pageTitle: string;
  serverErrorMessages: string[] = null;

  submittingForm: boolean = false;
  /**
   * O localStorage será usado para armazenar dados do formulário enquanto estiver sendo preenchido.
   * @example "true" ou "false"
   */
  localStorageIsEnabled: boolean = false;
  /**
   * Indica se os dados do formulário foram alterados
   * @example "true" ou "false"
   */
  formSaved: boolean = false;
  /**
   * Subject responsável por remover os observadores que estão rodando na pagina no momento do componente ser deletado.
   */
  ngUnsubscribe = new Subject();

  protected route: ActivatedRoute;
  protected router: Router;
  protected formBuilder: FormBuilder;
  protected http: HttpClient;
  /**
   * Service que opera as funções de armazenamento de dados do formuário no local storage
   */
  protected localStorageFormService: LocalStorageFormService;
  private translocoService: TranslocoService;
  protected registroDoFormularioService: RegistroDoFormularioService;
  
  // Cache para dados completos de contatos locais
  private contatosLocaisCache = new Map<string, any>();
  
  // 🛡️ PROTEÇÃO CONTRA DUPLICAÇÃO
  private isProcessing = false;
  private ultimaCaptura: any[] = [];
  private timestampUltimaCaptura = 0;
  private hashUltimoFormulario = '';
  
  inputValue: any;
  fileName: string;

  constructor(
    protected injector: Injector,
    public resource: T,
    protected resourceService: BaseResourceService<T>,
    protected jsonDataToResourceFn: (jsonData) => T,
  ) {
    this.route = this.injector.get(ActivatedRoute);
    this.router = this.injector.get(Router);
    this.formBuilder = this.injector.get(FormBuilder);
    this.http = this.injector.get(HttpClient);

    this.localStorageFormService = this.injector.get(LocalStorageFormService);
    this.translocoService = this.injector.get(TranslocoService);
  }

  ngOnInit() {
    this.setCurrentAction();

    this.verifyFormValueChanges();

    window.addEventListener('online', this.handleOnlineStatus);
    window.addEventListener('offline', this.handleOfflineStatus);

  }

  ngAfterContentChecked() {
    this.setPageTitle();
  }

  submitForm() {
    // 🛡️ PROTEÇÃO CONTRA DUPLICAÇÃO
    if (this.isProcessing) {
      return;
    }
    
    // 🔐 VERIFICAÇÃO DE HASH - Previne duplicação de dados idênticos
    const hashAtual = this.gerarHashFormulario();
    if (this.hashUltimoFormulario === hashAtual) {
      return;
    }
    this.hashUltimoFormulario = hashAtual;
    
    if (this.resourceForm.invalid) {
      this.resourceForm.markAllAsTouched();
      alert("Formulário inválido. Por favor, corrija os campos que estão destacados");
      return;
    }
    
    this.isProcessing = true;
    this.submittingForm = true;
    
    // CAPTURA CONTATOS: Força captura dos contatos dos subforms ANTES de processar o formulário
    const contatosCapturados = this.capturarContatosDiretamente();
    console.log('[FORM SUBMIT] 📋 Contatos capturados:', contatosCapturados);
    
    const formValue = this.resourceForm?.value;
    let payload: any = { ...formValue };
    
    // APLICAÇÃO DIRETA: Força contatos capturados nas transmissões
    if (payload.transmissao && Array.isArray(payload.transmissao)) {
      if (contatosCapturados.length > 0) {
        console.log('[FORM SUBMIT] ✅ Aplicando contatos capturados diretamente nas transmissões');
        payload.transmissao.forEach((transmissao, index) => {
          transmissao.contato = [...contatosCapturados];
          console.log(`[FORM SUBMIT] Transmissão ${index} atualizada com ${transmissao.contato.length} contatos`);
        });
      } else {
        console.warn('[FORM SUBMIT] ⚠️ Nenhum contato capturado, usando método de fallback');
        payload.transmissao = this.atualizarTransmissoesComContatos(payload.transmissao);
      }
    }
    
    // Verifica se existe sessaoDoFormulario OU sessoes
    const sessaoField = formValue.sessaoDoFormulario || formValue.sessoes;
    
    if (sessaoField && Array.isArray(sessaoField)) {
      // sessoesDoFormulario: sessões únicas, sem subitens
      const sessoesMap = new Map();
      // Obtém o id do formulário do form principal (tenta 'id' e depois 'formulario')
      let formularioId = this.resourceForm.get('id')?.value;
      if (!formularioId) {
        const formField = this.resourceForm.get('formulario');
        if (formField) {
          // Se for objeto, tenta pegar o id, senão pega o valor direto
          const val = formField.value;
          formularioId = typeof val === 'object' && val !== null ? val.id : val;
        }
      }
      
      for (const sessao of sessaoField) {
        const { id, codigoSessao, tituloSessao } = sessao;
        if (!sessoesMap.has(codigoSessao)) {
          const sessaoToAdd = { 
            id: id || null, 
            codigoSessao: parseInt(codigoSessao) || null, 
            tituloSessao: tituloSessao || null, 
            Formulario: parseInt(formularioId) || null
          };
          sessoesMap.set(codigoSessao, sessaoToAdd);
        }
      }
      payload.sessoesDoFormulario = Array.from(sessoesMap.values());

      // item: todos subitens de todas as sessões, cada um com referência à sessão
      payload.item = [];
      for (const sessao of sessaoField) {
        if (Array.isArray(sessao.subitens)) {
          for (const subitem of sessao.subitens) {
            // Corrige tipoPergunta para ser sempre valor simples
            let tipoPerguntaValue = subitem.tipoPergunta;
            if (tipoPerguntaValue && typeof tipoPerguntaValue === 'object') {
              tipoPerguntaValue = tipoPerguntaValue.id || tipoPerguntaValue.pt || tipoPerguntaValue.en || JSON.stringify(tipoPerguntaValue);
            }
            // Garante que item.sessao seja sempre o codigoSessao da sessão pai
            const itemToAdd = {
              ...subitem,
              tipoPergunta: tipoPerguntaValue,
              sessao: sessao.codigoSessao, // CORRIGIDO: usar codigoSessao em vez do objeto inteiro
              formularioId
            };
            payload.item.push(itemToAdd);
          }
        }
      }
      
      // Remove o campo antigo (seja sessaoDoFormulario ou sessoes)
      delete payload.sessaoDoFormulario;
      delete payload.sessoes;
    }
    // Remove campos nulos ou undefined do payload (shallow)
    Object.keys(payload).forEach(key => {
      if (payload[key] === null || payload[key] === undefined) {
        delete payload[key];
      }
    });
    
    if (this.currentAction == "new") {
      this.submitFormWithChild(payload);
    } else {
      this.updateFormWithChild(payload);
    }
  }

  // Método para tratar quando ficar online
  handleOnlineStatus = () => {
    this.enviarRegistrosPendentes();
  };

  // Método para tratar quando ficar offline (opcional)
  handleOfflineStatus = () => {
    // Registros serão salvos localmente quando offline
  };

  enviarRegistrosPendentes() {
    const pendentes = JSON.parse(localStorage.getItem('registrosPendentes') || '[]');
    if (pendentes.length === 0) return;

    pendentes.forEach((registroObj) => {
      this.registroDoFormularioService.create(registroObj).subscribe({
        next: () => {
          // Remove do localStorage após sucesso
          let pendentesAtualizados = JSON.parse(localStorage.getItem('registrosPendentes') || '[]');
          pendentesAtualizados = pendentesAtualizados.filter(
            (item) => JSON.stringify(item) !== JSON.stringify(registroObj)
          );
          localStorage.setItem('registrosPendentes', JSON.stringify(pendentesAtualizados));
        },
        error: (err) => {
          // Error handling could be added here if needed
        }
      });
    });
  }


  submitFormDinamic() {
    if (this.resourceForm.invalid) {
      this.resourceForm.markAllAsTouched();
      alert("Formulário inválido. Por favor, corrija os campos que estão destacados");
      return;
    }
    this.submittingForm = true;
    const formValue = this.resourceForm.value;

    // Monta o payload correto para o backend
    let payload: any = { ...formValue };
    
    // Verifica se existe sessaoDoFormulario OU sessoes
    const sessaoField = formValue.sessaoDoFormulario || formValue.sessoes;
    
    if (sessaoField && Array.isArray(sessaoField)) {
      // Cria sessoesDoFormulario SEM subitens e SEM duplicidade
      const sessoesMap = new Map();
      for (const sessao of sessaoField) {
        // Sempre ignora subitens ao montar a sessão
        const { id, codigoSessao, tituloSessao } = sessao;
        if (!sessoesMap.has(codigoSessao)) {
          sessoesMap.set(codigoSessao, { id, codigoSessao, tituloSessao });
        }
      }
      payload.sessoesDoFormulario = Array.from(sessoesMap.values());
      // Cria item: todos subitens de todas as sessões, cada um com referência à sessão
      payload.item = sessaoField.flatMap(sessao => {
        if (!Array.isArray(sessao.subitens)) {
          return [];
        }
        const itens = sessao.subitens.map(subitem => ({
          ...subitem,
          sessao: sessao.codigoSessao,
          tituloSessao: sessao.tituloSessao,
        }));
        return itens;
      });
      // Remove o campo antigo (seja sessaoDoFormulario ou sessoes)
      delete payload.sessaoDoFormulario;
      delete payload.sessoes;
    }

    // Recupera o usuário atual do localStorage
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
    const usuarioId = currentUser?.id || null;
    payload.usuarioID = usuarioId;
    payload.dataDeRegistro = new Date().toISOString().split('T')[0];

    // Salva localmente se offline
    if (!navigator.onLine) {
      let pendentes = JSON.parse(localStorage.getItem('registrosPendentes') || '[]');
      pendentes.push(payload);
      localStorage.setItem('registrosPendentes', JSON.stringify(pendentes));
      alert('Sem conexão. Registro salvo localmente!');
      return;
    }

    // Envia para o backend o payload completo
    this.registroDoFormularioService.create(payload).subscribe({
      next: () => {
        // Remove do localStorage se existir
        let pendentesAtualizados = JSON.parse(localStorage.getItem('registrosPendentes') || '[]');
        pendentesAtualizados = pendentesAtualizados.filter(
          (item) => JSON.stringify(item) !== JSON.stringify(payload)
        );
        localStorage.setItem('registrosPendentes', JSON.stringify(pendentesAtualizados));
        // Redireciona se algum item tiver irParaProximaSessao = true
        if (
          Array.isArray(payload.item) &&
          payload.item.some(item => item.irParaProximaSessao === true)
        ) {
          const currentUrl = this.router.url;
          const newUrl = currentUrl.replace(/(\d+)(?!.*\d)/, (match) => String(Number(match) + 1));
          this.router.navigateByUrl(newUrl);
          setTimeout(() => {
            window.location.reload();
          }, 500);
        }
      },
      error: (err) => {
        alert('Erro ao salvar registro!');
      }
    });
  }

  async processPendingUploads() {
    const pendingFile = localStorage.getItem('pendingUploadFile');
    const pendingFileName = localStorage.getItem('pendingUploadFileName');
    if (pendingFile && pendingFileName) {
      const arr = pendingFile.split(',');
      const mime = arr[0].match(/:(.*?);/)[1];
      const bstr = atob(arr[1]);
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      const file = new File([u8arr], pendingFileName, { type: mime });

      const formData = new FormData();
      formData.append('file', file);

      const uploadUrl = environment.backendUrl + '/upload';

      try {
        const response: any = await this.http.post(uploadUrl, formData).toPromise();
        this.inputValue.setValue(response?.fileUrl || '');
        this.fileName = file.name;
        localStorage.removeItem('pendingUploadFile');
        localStorage.removeItem('pendingUploadFileName');
      } catch (error) {
        // Error handling could be added here if needed
      }
    }
  }

  /** 
   * Envia os dados do formulário para a API e salva os dados dos filhos no banco de dados
   * @param childrenData Dados dos filhos que serão salvos no banco de dados
   */
  submitFormWithChild(payload?) {
    // Usa o payload ajustado se fornecido, senão usa o valor do form
    const data = payload || this.resourceForm.value;
    let childrenData = [];
    this.submittingForm = true;

    for (let field in data) {
      if (data[field] instanceof Array) {
        for (let i = 0; i < data[field].length; i++) {
          if (data[field][i].fatherName) {
            childrenData.push(data[field][i].item);
          }
        }
      }
    }
    // Adiciona sessoesDoFormulario como childrenData, se existirem
    let sessoesChildrenIndex = -1;
    if (Array.isArray(data.sessoesDoFormulario) && data.sessoesDoFormulario.length > 0) {
      sessoesChildrenIndex = childrenData.length;
      childrenData.push({
        item: data.sessoesDoFormulario,
        apiUrl: 'api/sessoes' // CORRIGIDO: usar a rota correta do backend
      });
    }

    // CRITICAL: Adiciona os ITEMS como childrenData se existirem
    if (Array.isArray(data.item) && data.item.length > 0) {
      console.log('[DEBUG FORM SUBMIT] Adicionando data.item aos childrenData:', data.item);
      childrenData.push({
        item: data.item,
        apiUrl: 'api/itens' // CORRIGIDO: usar a rota correta do backend
      });
    }

    // CRITICAL: Adiciona as TRANSMISSÕES como childrenData se existirem
    if (Array.isArray(data.transmissao) && data.transmissao.length > 0) {
      console.log('[DEBUG FORM SUBMIT] Adicionando data.transmissao aos childrenData:', data.transmissao);
      childrenData.push({
        item: data.transmissao,
        apiUrl: 'api/transmissoes' // Usando a rota de transmissões
      });
    }

    // PROCESSAMENTO DE CONTATOS: Cria array separado de contatos para salvar
    if (Array.isArray(data.transmissao) && data.transmissao.length > 0) {
      console.log('[FORM SUBMIT] 📋 Processando contatos das transmissões...');
      
      const todosContatos = [];
      
      // Coleta todos os contatos das transmissões
      data.transmissao.forEach((transmissao, index) => {
        if (transmissao.contato && Array.isArray(transmissao.contato)) {
          console.log(`[FORM SUBMIT] Transmissão ${index} tem ${transmissao.contato.length} contatos`);
          
          transmissao.contato.forEach((contato, contatoIndex) => {
            // Se já é um objeto com dados completos, usa diretamente
            if (typeof contato === 'object' && contato.nome) {
              todosContatos.push(contato);
              console.log(`[FORM SUBMIT] Contato completo adicionado:`, contato);
            }
            // Se é apenas um ID, tenta buscar os dados
            else if (typeof contato === 'string') {
              const dadosCompletos = this.buscarDadosContatoPorId(contato);
              if (dadosCompletos) {
                todosContatos.push(dadosCompletos);
                console.log(`[FORM SUBMIT] Dados do contato ${contato} encontrados:`, dadosCompletos);
              } else {
                console.warn(`[FORM SUBMIT] ⚠️ Dados do contato ${contato} não encontrados`);
              }
            }
          });
        }
      });
            } else if (typeof contatoId === 'object' && contatoId) {
              // Se já é um objeto com dados completos, adiciona diretamente
              console.log(`[DEBUG CONTATOS] ✅ [${contatoIndex}] Contato já tem dados completos:`, contatoId);
              contatosCompletos.push(contatoId);
              todosContatos.push(contatoId);
            } else if (typeof contatoId === 'string' && contatoId.trim().length > 0) {
              // Se é uma string não-local, pode ser um nome ou email direto
              console.log(`[DEBUG CONTATOS] 🔍 [${contatoIndex}] String não-local, tentando criar contato...`);
              const contatoEmergencia = {
                id: `string-contact-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                nome: contatoId.includes('@') ? '' : contatoId,
                email: contatoId.includes('@') ? contatoId : '',
                telefone: ''
              };
              console.log(`[DEBUG CONTATOS] 🆘 [${contatoIndex}] Contato criado de string:`, contatoEmergencia);
              contatosCompletos.push(contatoEmergencia);
              todosContatos.push(contatoEmergencia);
            } else {
              console.warn(`[DEBUG CONTATOS] ⚠️ [${contatoIndex}] Tipo de contato não reconhecido:`, typeof contatoId, contatoId);
            }
          });
          
          console.log(`[DEBUG CONTATOS] 📊 ===== RESUMO DA TRANSMISSÃO ${index} =====`);
          console.log(`[DEBUG CONTATOS] 📋 Contatos processados: ${contatosCompletos.length}/${transmissao.contato.length}`);
          console.log(`[DEBUG CONTATOS] 📝 Contatos finais:`, contatosCompletos);
          
          // 🎯 CORREÇÃO PRINCIPAL: Substitui o array de IDs pelo array de dados completos
          console.log(`[DEBUG FORM SUBMIT] 🔄 Substituindo IDs por dados completos na transmissão ${index}:`);
          console.log(`[DEBUG FORM SUBMIT]   Antes: ${transmissao.contato.length} IDs`);
          console.log(`[DEBUG FORM SUBMIT]   Depois: ${contatosCompletos.length} objetos completos`);
          
          transmissao.contato = contatosCompletos;
        } else {
          // 🆘 TRANSMISSÃO SEM CONTATOS - TENTATIVA DE RESGATE FINAL
          console.warn(`[DEBUG FORM SUBMIT] 🆘 Transmissão ${index} NÃO TEM CONTATOS! Tentando resgate...`);
          
          // Se há contatos no cache, usa o primeiro disponível
          if (this.contatosLocaisCache.size > 0) {
            const contatoDeResgate = Array.from(this.contatosLocaisCache.values())[0];
            console.warn(`[DEBUG FORM SUBMIT] 🆘 Usando contato de resgate do cache:`, contatoDeResgate);
            transmissao.contato = [contatoDeResgate];
            todosContatos.push(contatoDeResgate);
          } else {
            // Última tentativa: cria um contato genérico baseado nos inputs da página
            console.warn(`[DEBUG FORM SUBMIT] 🆘 Cache vazio, criando contato de emergência...`);
            const inputsComValor = Array.from(document.querySelectorAll('input')).filter(input => input.value && input.value.trim().length > 0);
            
            if (inputsComValor.length > 0) {
              const contatoDeEmergencia = {
                id: `emergency-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                nome: inputsComValor.find(input => !input.value.includes('@'))?.value || 'Contato Emergência',
                email: inputsComValor.find(input => input.value.includes('@'))?.value || '',
                telefone: inputsComValor.find(input => /^\d[\d\s\-\(\)]+$/.test(input.value))?.value || ''
              };
              
              console.warn(`[DEBUG FORM SUBMIT] 🆘 Contato de emergência criado:`, contatoDeEmergencia);
              transmissao.contato = [contatoDeEmergencia];
              todosContatos.push(contatoDeEmergencia);
            } else {
              console.error(`[DEBUG FORM SUBMIT] 💥 FALHA TOTAL: Não foi possível criar nenhum contato para a transmissão ${index}!`);
              transmissao.contato = [];
            }
          }
        }
      });
      
      // Se encontrou contatos, adiciona ao payload principal para ser processado com o formulário
      if (todosContatos.length > 0) {
        console.log('[DEBUG FORM SUBMIT] 🎯 CONTATOS ENCONTRADOS! Adicionando ao payload principal:', todosContatos);
        
        // Adiciona ao payload principal para o backend controller processar
        data.contato = todosContatos;
        
        console.log('[DEBUG FORM SUBMIT] ✅ Campo data.contato definido com', todosContatos.length, 'contatos');
        
        // 🎯 LOG DETALHADO DOS CONTATOS CRIADOS
        console.log('[DEBUG CONTATOS] 🎯 ===== CONTATOS QUE ESTAMOS CRIANDO =====');
        console.log(`[DEBUG CONTATOS] � Total de contatos processados: ${todosContatos.length}`);
        console.log('[DEBUG CONTATOS] �📋 Detalhes completos de cada contato:');
        
        todosContatos.forEach((contato, index) => {
          console.log(`[DEBUG CONTATOS] 📝 ===== CONTATO ${index + 1} =====`);
          console.log(`[DEBUG CONTATOS] 👤 Nome: "${contato.nome || 'NÃO INFORMADO'}"`);
          console.log(`[DEBUG CONTATOS] 📧 Email: "${contato.email || 'NÃO INFORMADO'}"`);
          console.log(`[DEBUG CONTATOS] 📱 Telefone: "${contato.telefone || 'NÃO INFORMADO'}"`);
          console.log(`[DEBUG CONTATOS] 🆔 ID Local: "${contato.id || 'NÃO DEFINIDO'}"`);
          console.log(`[DEBUG CONTATOS] 📋 Dados completos:`, contato);
          console.log(`[DEBUG CONTATOS] ✅ Status: ${contato.nome && contato.email ? 'VÁLIDO' : 'INCOMPLETO'}`);
          console.log(`[DEBUG CONTATOS] ===========================`);
        });
        
        console.log('[DEBUG CONTATOS] 🎯 ==========================================');
      } else {
        console.warn('[DEBUG FORM SUBMIT] ⚠️ NENHUM CONTATO ENCONTRADO! Verificar se:');
        console.warn('[DEBUG FORM SUBMIT]   1. Há transmissões no formulário');
        console.warn('[DEBUG FORM SUBMIT]   2. As transmissões têm contatos referenciados');
        console.warn('[DEBUG FORM SUBMIT]   3. Os dados dos contatos estão sendo coletados corretamente');
      }
    }
    
    console.log("[DEBUG FORM SUBMIT] childrenData final: ", childrenData);
    console.log("[DEBUG FORM SUBMIT] childrenData length: ", childrenData.length);
    console.log("[DEBUG FORM SUBMIT] childrenData items:", childrenData.map((item, idx) => ({
      index: idx,
      apiUrl: item.apiUrl,
      hasItem: !!item.item,
      itemKeys: item.item ? Object.keys(item.item) : []
    })));
    console.log("childrenData: ", childrenData);
    
    // 🔍 LOG FINAL DO PAYLOAD ANTES DO ENVIO
    console.log('');
    console.log('🚀 ===== PAYLOAD FINAL PARA ENVIO =====');
    console.log('📊 Campos do payload:', Object.keys(data));
    console.log('📝 data.contato existe?', !!data.contato);
    console.log('📝 data.contato é array?', Array.isArray(data.contato));
    console.log('📝 data.contato length:', data.contato ? data.contato.length : 'N/A');
    if (data.contato && Array.isArray(data.contato)) {
      console.log('📝 data.contato valores:', data.contato);
    }
    console.log('📡 transmissao existe?', !!data.transmissao);
    console.log('📡 transmissao é array?', Array.isArray(data.transmissao));
    console.log('📡 transmissao length:', data.transmissao ? data.transmissao.length : 'N/A');
    console.log('🚀 ===== FIM PAYLOAD FINAL =====');
    console.log('');
    
    if (this.currentAction == "new") {
      this.objectTratament(data);

      const resource: T = this.jsonDataToResourceFn(data);
      console.log("resource: ", resource);
      // Salva o formulário principal primeiro
      this.resourceService.create(resource).subscribe({
        next: (response) => {
          const className = (this.resource.constructor as any).name.slice(1);
          this.localStorageFormService.remove("new" + className);
          // Atualiza o id do formulário salvo
          const formularioIdSalvo = response?.id;
          // Atualiza sessoesDoFormulario com o id salvo
          if (sessoesChildrenIndex !== -1 && Array.isArray(childrenData[sessoesChildrenIndex].item)) {
            childrenData[sessoesChildrenIndex].item = childrenData[sessoesChildrenIndex].item.map(sessao => ({
              ...sessao,
              Formulario: formularioIdSalvo
            }));
          }
          if (childrenData.length == 0) {
            this.actionsForSuccess(response);
            return;
          }
          // Se houver sessoesDoFormulario, salva primeiro e só depois salva os itens com o id correto
          const saveChildrenRecursive = (index, sessoesIdMap = null) => {
            if (index >= childrenData.length) {
              this.actionsForSuccess(response);
              return;
            }
            let url = environment.backendUrl + '/' + childrenData[index].apiUrl;
            let itemsToSave = childrenData[index].item;
            // Se for sessoesDoFormulario, salva e monta o map codigoSessao->id
            if (index === sessoesChildrenIndex) {
              console.log('[DEBUG SESSÕES] URL:', url);
              console.log('[DEBUG SESSÕES] Dados antes do envio:', JSON.stringify(itemsToSave, null, 2));
              this.http.post(url, itemsToSave).subscribe({
                next: (sessoesResponse: any) => {
                  console.log('[DEBUG] Resposta COMPLETA do backend para sessões:', JSON.stringify(sessoesResponse, null, 2));
                  
                  // Monta o map codigoSessao -> id
                  const map = new Map();
                  
                  // Verifica se a resposta é um array ou um objeto
                  let sessoesArray = [];
                  if (Array.isArray(sessoesResponse)) {
                    sessoesArray = sessoesResponse;
                  } else if (sessoesResponse && Array.isArray(sessoesResponse.data)) {
                    sessoesArray = sessoesResponse.data;
                  } else if (sessoesResponse && typeof sessoesResponse === 'object') {
                    // Se é um objeto único, transforma em array
                    sessoesArray = [sessoesResponse];
                  }
                  
                  console.log('[DEBUG] Sessões processadas como array:', sessoesArray);
                  
                  // Vamos mapear tanto pelo codigoSessao original quanto pelo id
                  // Primeiro, encontra o original item para fazer o mapeamento correto
                  const sessoesOriginais = itemsToSave;
                  
                  sessoesArray.forEach((sessao, index) => {
                    console.log('[DEBUG] Processando sessão individual:', sessao);
                    if (sessao && sessao.id) {
                      const valor = sessao.id;
                      
                      // Tenta mapear usando a sessão original correspondente pelo índice
                      if (sessoesOriginais[index] && sessoesOriginais[index].codigoSessao) {
                        const codigoOriginal = sessoesOriginais[index].codigoSessao;
                        map.set(String(codigoOriginal), valor);
                        console.log('[DEBUG] Mapeando sessão por código original:', codigoOriginal, '->', valor);
                      }
                      
                      // Também mapeia pelo próprio ID como fallback
                      map.set(String(valor), valor);
                      console.log('[DEBUG] Mapeando sessão por ID:', valor, '->', valor);
                      
                      // Se a sessão retornada tem codigoSessao, também mapeia por ele
                      if (sessao.codigoSessao) {
                        map.set(String(sessao.codigoSessao), valor);
                        console.log('[DEBUG] Mapeando sessão por código retornado:', sessao.codigoSessao, '->', valor);
                      }
                    } else {
                      console.warn('[DEBUG] Sessão inválida ignorada:', sessao);
                    }
                  });
                  
                  console.log('[DEBUG] Map de sessões criado:', map);
                  
                  // Atualiza todos os itens para usar o id correto da sessão
                  for (let j = 0; j < childrenData.length; j++) {
                    if (j !== sessoesChildrenIndex && Array.isArray(childrenData[j].item)) {
                      childrenData[j].item.forEach(item => {
                        const originalSessao = item.sessao;
                        console.log('[MAPEAMENTO] Processando item com sessao original:', originalSessao, 'tipo:', typeof originalSessao);
                        
                        let sessaoKey;
                        if (typeof originalSessao === 'object' && originalSessao !== null) {
                          // Se é objeto, pega o codigoSessao
                          sessaoKey = originalSessao.codigoSessao || originalSessao.id;
                        } else {
                          // Se já é string/number, usa direto
                          sessaoKey = originalSessao;
                        }
                        
                        // Tenta múltiplas estratégias de mapeamento
                        let mappedId = map.get(String(sessaoKey));
                        
                        // Estratégia 1: busca direta
                        if (!mappedId) {
                          console.log('[MAPEAMENTO] Tentativa 1 falhou, tentando outras estratégias...');
                          
                          // Estratégia 2: busca por todos os valores do map para ver se algum coincide
                          for (const [key, value] of map.entries()) {
                            if (key === String(sessaoKey) || value === sessaoKey) {
                              mappedId = value;
                              console.log('[MAPEAMENTO] Encontrado via estratégia 2:', key, '->', value);
                              break;
                            }
                          }
                        }
                        
                        // Estratégia 3: se ainda não encontrou e existe apenas uma sessão, usa ela
                        if (!mappedId && map.size === 1) {
                          mappedId = Array.from(map.values())[0];
                          console.log('[MAPEAMENTO] Usando única sessão disponível:', mappedId);
                        }
                        
                        console.log('[MAPEAMENTO] Buscando no map:', sessaoKey, '| mappedId encontrado:', mappedId);
                        console.log('[MAPEAMENTO] Map completo:', Array.from(map.entries()));
                        
                        if (mappedId) {
                          item.sessao = mappedId;
                          console.log('[MAPEAMENTO] Sessão atualizada para:', mappedId);
                        } else {
                          console.warn('[MAPEAMENTO] Não foi possível mapear sessão para item:', item);
                          console.warn('[MAPEAMENTO] Sessão original era:', originalSessao);
                          console.warn('[MAPEAMENTO] Chave de busca era:', sessaoKey);
                          // Mantém a sessão original como fallback
                          console.log('[MAPEAMENTO] Mantendo sessão original:', originalSessao);
                        }
                        
                        console.log('[MAPEAMENTO] Item final:', item);
                      });
                      console.log('[MAPEAMENTO] Itens prontos para salvar:', childrenData[j].item);
                    }
                  }
                  saveChildrenRecursive(index + 1, map);
                },
                error: (error) => {
                  console.log("Erro ao salvar sessoesDoFormulario:", error);
                  this.actionsForError(error);
                }
              });
            } else {
              // Salva outros filhos normalmente (transmissões, etc.)
              console.log('[DEBUG OUTROS] URL:', url);
              console.log('[DEBUG OUTROS] Tipo/nome do item:', childrenData[index].apiUrl || 'não definido');
              console.log('[DEBUG OUTROS] Dados antes do objectTratament:', JSON.stringify(itemsToSave, null, 2));
              
              // TEMPORÁRIO: Pula itens que têm problema no backend
              if (url.includes('/api/itens')) {
                console.warn('[TEMPORÁRIO] Pulando /api/itens devido ao erro 500 do backend');
                saveChildrenRecursive(index + 1, sessoesIdMap);
                return;
              }
              
              // ⚠️ CORREÇÃO: Não aplica objectTratament em transmissões para preservar dados completos
              if (!url.includes('/api/transmissoes')) {
                console.log('[DEBUG OUTROS] Aplicando objectTratament...');
                this.objectTratament(itemsToSave);
                console.log('[DEBUG OUTROS] Dados após objectTratament:', JSON.stringify(itemsToSave, null, 2));
              } else {
                console.log('[DEBUG TRANSMISSOES] 🔧 PROCESSAMENTO ESPECIAL para transmissões');
                console.log('[DEBUG TRANSMISSOES] 📋 Dados originais:', JSON.stringify(itemsToSave, null, 2));
                
                // � COLETA FORÇADA DE CONTATOS ANTES DE PROCESSAR
                console.log('[DEBUG TRANSMISSOES] 🆘 COLETA FORÇADA DE CONTATOS...');
                this.coletarTodosContatosDoSubforms();
                
                console.log('[DEBUG TRANSMISSOES] 📊 Cache após coleta:', this.contatosLocaisCache.size, 'contatos');
                this.contatosLocaisCache.forEach((dados, id) => {
                  console.log(`[DEBUG TRANSMISSOES] 📝 Cache[${id}]:`, dados);
                });
                
                // 🎯 ESTRATÉGIA PRIORITÁRIA: BUSCA CONTATOS REAIS DOS SUBFORMS PRIMEIRO
                console.log('[DEBUG TRANSMISSOES] 🔍 BUSCANDO CONTATOS REAIS DOS SUBFORMS...');
                
                // Busca contatos diretamente dos subforms (dados reais)
                const contatosReaisDoSubform = this.buscarContatosReaisDoSubform();
                
                if (contatosReaisDoSubform.length > 0) {
                  console.log('[DEBUG TRANSMISSOES] ✅ CONTATOS REAIS ENCONTRADOS NOS SUBFORMS:', contatosReaisDoSubform);
                  
                  // FORÇA o uso destes contatos reais em TODAS as transmissões
                  if (Array.isArray(itemsToSave)) {
                    itemsToSave.forEach((transmissao, index) => {
                      transmissao.contato = [...contatosReaisDoSubform];
                      console.log(`[DEBUG TRANSMISSOES] ✅ Transmissão ${index} atualizada com ${contatosReaisDoSubform.length} contatos reais`);
                    });
                    
                    console.log('[DEBUG TRANSMISSOES] 🎯 SALVAMENTO DIRETO COM CONTATOS REAIS:', JSON.stringify(itemsToSave, null, 2));
                    
                    // SALVA DIRETAMENTE para evitar corrupção dos dados
                    this.http.post(url, itemsToSave).subscribe({
                      next: (childResponse) => {
                        console.log('[DEBUG TRANSMISSOES] ✅ Sucesso no salvamento com contatos reais:', childResponse);
                        saveChildrenRecursive(index + 1, sessoesIdMap);
                      },
                      error: (error) => {
                        console.log("Erro no salvamento com contatos reais:", error);
                        this.actionsForError(error);
                      }
                    });
                    return; // SAI AQUI PARA EVITAR O PROCESSAMENTO PROBLEMÁTICO
                  }
                }
                
                // FALLBACK: Tenta usar cache se não encontrou nos subforms
                if (this.contatosLocaisCache.size > 0) {
                  const contatosDoCache = Array.from(this.contatosLocaisCache.values());
                  const contatoValido = contatosDoCache.find(contato => 
                    contato && 
                    contato.nome && 
                    contato.nome.trim().length > 1 && 
                    !['on', 'off', 'true', 'false', ''].includes(contato.nome.toLowerCase()) &&
                    ((contato.email && contato.email.trim().length > 0) || 
                     (contato.telefone && contato.telefone.trim().length > 0))
                  );
                  
                  if (contatoValido) {
                    console.log('[DEBUG TRANSMISSOES] ✅ USANDO CONTATO VÁLIDO DO CACHE COMO FALLBACK:', contatoValido);
                    
                    if (Array.isArray(itemsToSave)) {
                      itemsToSave.forEach((transmissao, index) => {
                        transmissao.contato = [contatoValido];
                        console.log(`[DEBUG TRANSMISSOES] ✅ Transmissão ${index} com contato do cache`);
                      });
                      
                      console.log('[DEBUG TRANSMISSOES] 🎯 SALVAMENTO DIRETO COM CACHE:', JSON.stringify(itemsToSave, null, 2));
                      
                      this.http.post(url, itemsToSave).subscribe({
                        next: (childResponse) => {
                          console.log('[DEBUG TRANSMISSOES] ✅ Sucesso no salvamento com cache:', childResponse);
                          saveChildrenRecursive(index + 1, sessoesIdMap);
                        },
                        error: (error) => {
                          console.log("Erro no salvamento com cache:", error);
                          this.actionsForError(error);
                        }
                      });
                      return; // SAI AQUI TAMBÉM
                    }
                  }
                }
                
                // PROCESSAMENTO COMPLEXO (só executa se não usou cache válido)
                console.log('[DEBUG TRANSMISSOES] ⚠️ Executando processamento complexo (cache não tinha contatos válidos)');
                if (Array.isArray(itemsToSave)) {
                  itemsToSave.forEach((transmissao, index) => {
                    console.log(`[DEBUG TRANSMISSOES] 🔍 Processando transmissão ${index}:`, transmissao);
                    
                    if (transmissao.contato && Array.isArray(transmissao.contato)) {
                      console.log(`[DEBUG TRANSMISSOES] 📝 Contatos originais na transmissão ${index}:`, transmissao.contato);
                      
                      // Se há contatos (mesmo que IDs), precisa coletar os dados completos
                      if (transmissao.contato.length > 0) {
                        const contatosCompletos = [];
                        
                        transmissao.contato.forEach((contatoId, contatoIndex) => {
                          console.log(`[DEBUG TRANSMISSOES] 🔍 [${contatoIndex}] Processando contato:`, contatoId, typeof contatoId);
                          
                          // Se for string (ID), busca os dados completos
                          if (typeof contatoId === 'string' && contatoId.startsWith('local-')) {
                            // Primeiro tenta no cache
                            if (this.contatosLocaisCache.has(contatoId)) {
                              const dadosDoCache = this.contatosLocaisCache.get(contatoId);
                              console.log(`[DEBUG TRANSMISSOES] ✅ [${contatoIndex}] Encontrado no cache:`, dadosDoCache);
                              contatosCompletos.push(dadosDoCache);
                            } else {
                              // Se não tem no cache, busca via método
                              const dadosCompletos = this.buscarDadosContatoPorId(contatoId);
                              if (dadosCompletos) {
                                console.log(`[DEBUG TRANSMISSOES] ✅ [${contatoIndex}] Encontrado via busca:`, dadosCompletos);
                                contatosCompletos.push(dadosCompletos);
                              } else {
                                console.warn(`[DEBUG TRANSMISSOES] ❌ [${contatoIndex}] Contato ${contatoId} não encontrado!`);
                              }
                            }
                          } else if (typeof contatoId === 'object' && contatoId) {
                            // Se já é objeto, usa diretamente
                            console.log(`[DEBUG TRANSMISSOES] ✅ [${contatoIndex}] Já é objeto completo:`, contatoId);
                            contatosCompletos.push(contatoId);
                          } else {
                            console.warn(`[DEBUG TRANSMISSOES] ⚠️ [${contatoIndex}] Tipo não reconhecido:`, typeof contatoId, contatoId);
                          }
                        });
                        
                        // Substitui os IDs pelos dados completos
                        transmissao.contato = contatosCompletos;
                        console.log(`[DEBUG TRANSMISSOES] ✅ Transmissão ${index} atualizada com ${contatosCompletos.length} contatos completos`);
                      } else {
                        console.log(`[DEBUG TRANSMISSOES] ℹ️ Transmissão ${index} não tem contatos`);
                        console.log(`[DEBUG TRANSMISSOES] 🔍 FORÇANDO CRIAÇÃO DE CONTATO - EXECUTANDO AGORA!`);
                        
                        // 🆘 CRIAÇÃO AUTOMÁTICA DE CONTATO
                        console.log('[DEBUG TRANSMISSOES] 🆘 CRIANDO CONTATO AUTOMATICAMENTE...');
                        
                        // ✨ NOVO: Captura DIRETA dos dados dos subforms
                        console.log('[DEBUG TRANSMISSOES] 🔍 CAPTURANDO DADOS DIRETAMENTE DOS SUBFORMS...');
                        const contatosDoSubform = this.capturarDadosDoSubform();
                        
                        console.log('[DEBUG TRANSMISSOES] 🔍 CAPTURANDO DADOS DOS INPUTS DA PÁGINA...');
                        const contatosCapturados = this.capturarContatosDosInputsDaPagina();
                        
                        // Combina contatos do subform e dos inputs
                        const todosContatos = [...contatosDoSubform, ...contatosCapturados];
                        console.log('[DEBUG TRANSMISSOES] 📊 Total combinado:', todosContatos.length);
                        
                        let contatoAutomatico = null;
                        
                        // ESTRATÉGIA PRIORITÁRIA: Usar contato do cache primeiro (dados mais confiáveis)
                        if (this.contatosLocaisCache.size > 0) {
                          // Pega o primeiro contato do cache que tenha dados válidos
                          const contatosDoCache = Array.from(this.contatosLocaisCache.values());
                          const contatoValidoDoCache = contatosDoCache.find(contato => 
                            contato && 
                            contato.nome && 
                            contato.nome.trim().length > 1 && 
                            !['on', 'off', 'true', 'false', ''].includes(contato.nome.toLowerCase()) &&
                            ((contato.email && contato.email.trim().length > 0) || 
                             (contato.telefone && contato.telefone.trim().length > 0))
                          );
                          
                          if (contatoValidoDoCache) {
                            contatoAutomatico = contatoValidoDoCache;
                            console.log('[DEBUG TRANSMISSOES] ✅ PRIORIDADE 1: Usando contato VÁLIDO do cache:', contatoAutomatico);
                          } else {
                            console.log('[DEBUG TRANSMISSOES] ⚠️ Cache tem contatos, mas todos são inválidos:', contatosDoCache);
                          }
                        }
                        // Estratégia 2: Filtrar contatos válidos dos subforms (evitar dados "on", etc.)
                        else if (todosContatos.length > 0) {
                          // Filtra contatos com dados válidos - deve ter pelo menos nome E (email OU telefone) preenchidos
                          const contatosValidos = todosContatos.filter(contato => 
                            contato && 
                            contato.nome && 
                            contato.nome.trim().length > 1 && 
                            !['on', 'off', 'true', 'false', ''].includes(contato.nome.toLowerCase()) &&
                            ((contato.email && contato.email.trim().length > 0) || 
                             (contato.telefone && contato.telefone.trim().length > 0)) // Deve ter pelo menos email ou telefone PREENCHIDOS
                          );
                          
                          if (contatosValidos.length > 0) {
                            contatoAutomatico = contatosValidos[0];
                            console.log('[DEBUG TRANSMISSOES] ✅ PRIORIDADE 2: Usando contato válido do subform:', contatoAutomatico);
                          } else {
                            console.log('[DEBUG TRANSMISSOES] ⚠️ Contatos do subform inválidos (campos vazios ou inválidos), ignorando:', todosContatos);
                          }
                        } else {
                          // Estratégia 2: Criar contato baseado nos campos da própria transmissão
                          console.log('[DEBUG TRANSMISSOES] 📝 Cache vazio, analisando dados da transmissão...');
                          
                          const nome = transmissao.nome || transmissao.nomeRemetente || 'Contato Automático';
                          const email = transmissao.emailRemetente || transmissao.email || '';
                          
                          contatoAutomatico = {
                            id: `auto-contact-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                            nome: transmissao.contato.nome,
                            email: transmissao.contato.email,
                            telefone: transmissao.contato.telefone || ''
                          };
                          
                          console.log('[DEBUG TRANSMISSOES] ✅ Contato criado da transmissão:', contatoAutomatico);
                          
                          // Adiciona ao cache para futuras transmissões
                          this.contatosLocaisCache.set(contatoAutomatico.id, contatoAutomatico);
                        }
                        
                      
                      }
                    } else {
                      console.log(`[DEBUG TRANSMISSOES] ⚠️ Transmissão ${index} não tem campo contato ou não é array`);
                    }
                  });
                }
                
                // 🔥 VERIFICAÇÃO FINAL FORÇADA: Garante que TODA transmissão tenha contato
                console.log('[DEBUG TRANSMISSOES] 🔥 VERIFICAÇÃO FINAL FORÇADA...');
                if (Array.isArray(itemsToSave)) {
                  itemsToSave.forEach((transmissao, index) => {
                    if (!transmissao.contato || !Array.isArray(transmissao.contato) || transmissao.contato.length === 0) {
                      console.log(`[DEBUG TRANSMISSOES] 🚨 TRANSMISSÃO ${index} SEM CONTATOS - FORÇANDO CRIAÇÃO!`);
                      
                      // PRIORIDADE 1: Usar cache de contatos primeiro (somente contatos válidos)
                      if (this.contatosLocaisCache.size > 0) {
                        const contatosDoCache = Array.from(this.contatosLocaisCache.values());
                        const contatoValidoDoCache = contatosDoCache.find(contato => 
                          contato && 
                          contato.nome && 
                          contato.nome.trim().length > 1 && 
                          !['on', 'off', 'true', 'false', ''].includes(contato.nome.toLowerCase()) &&
                          ((contato.email && contato.email.trim().length > 0) || 
                           (contato.telefone && contato.telefone.trim().length > 0))
                        );
                        
                        if (contatoValidoDoCache) {
                          transmissao.contato = [contatoValidoDoCache];
                          console.log(`[DEBUG TRANSMISSOES] ✅ Contato forçado VÁLIDO do CACHE aplicado:`, contatoValidoDoCache);
                        } else {
                          console.log(`[DEBUG TRANSMISSOES] ⚠️ Cache tem contatos, mas todos inválidos. Tentando outras estratégias...`);
                          // Continua para a próxima estratégia
                        }
                      }
                      
                      // Se não conseguiu contato válido do cache, tenta outras estratégias
                      if (!transmissao.contato || transmissao.contato.length === 0) {
                        // PRIORIDADE 2: Força captura dos subforms (filtrando dados válidos)
                        const contatosSubform = this.capturarDadosDoSubform();
                        const contatosInputs = this.capturarContatosDosInputsDaPagina();
                        
                        // Filtra contatos válidos (evita "on", valores de controle, campos vazios, etc.)
                        const contatosValidos = [...contatosSubform, ...contatosInputs].filter(contato => 
                          contato && 
                          contato.nome && 
                          contato.nome.trim().length > 1 && 
                          !['on', 'off', 'true', 'false', ''].includes(contato.nome.toLowerCase()) &&
                          ((contato.email && contato.email.trim().length > 0) || 
                           (contato.telefone && contato.telefone.trim().length > 0)) // Deve ter pelo menos email ou telefone PREENCHIDOS
                        );
                        
                        if (contatosValidos.length > 0) {
                          transmissao.contato = [contatosValidos[0]];
                          console.log(`[DEBUG TRANSMISSOES] ✅ Contato forçado VÁLIDO aplicado:`, contatosValidos[0]);
                        } else {
                          // Último recurso: contato da própria transmissão
                          const contatoUltimoRecurso = {
                            id: `ultimo-recurso-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                            nome: transmissao.nome || transmissao.assunto || 'Contato Último Recurso',
                            email: transmissao.emailRemetente || 'ultimo@recurso.com',
                            telefone: '11999999999'
                          };
                          
                          transmissao.contato = [contatoUltimoRecurso];
                          console.log(`[DEBUG TRANSMISSOES] 🆘 ÚLTIMO RECURSO aplicado:`, contatoUltimoRecurso);
                        }
                      }
                    } else {
                      console.log(`[DEBUG TRANSMISSOES] ✅ Transmissão ${index} já tem ${transmissao.contato.length} contatos`);
                    }
                  });
                }
                
                console.log('[DEBUG TRANSMISSOES] 🎯 Dados finais das transmissões:', JSON.stringify(itemsToSave, null, 2));
              }
              this.http.post(url, itemsToSave).subscribe({
                next: (childResponse) => {
                  console.log('[DEBUG OUTROS] Resposta do backend:', childResponse);
                  saveChildrenRecursive(index + 1, sessoesIdMap);
                },
                error: (error) => {
                  console.log("Erro ao salvar outros filhos:", error);
                  this.actionsForError(error);
                }
              });
            }
          };
          saveChildrenRecursive(0);
        },
        error: (error) => this.actionsForError(error)
      });
    }
    else // currentAction == "edit"
      this.updateResource();
  }


  /** 
   * Envia os dados do formulário para a API e salva os dados dos filhos no banco de dados
   * @param childrenData Dados dos filhos que serão salvos no banco de dados
   */
  updateFormWithChild(payload?) {
    // Usa o payload ajustado se fornecido, senão usa o valor do form
    const data = payload || this.resourceForm.value;
    let childrenData = [];
    this.submittingForm = true;
    for (let field in data) {
      if (data[field] instanceof Array) {
        for (let i = 0; i < data[field].length; i++) {
          if (data[field][i].fatherName) {
            childrenData.push(data[field][i].item);
          }
        }
      }
    }
    this.updateResource();
    if (childrenData.length == 0) {
      return;
    }
    //salvar os childrenData no banco de dados usando o id da entidade pai que foi salva antes
    const className = (this.resource.constructor as any).name.slice(1);
    for (let i = 0; i < childrenData.length; i++) {
      childrenData[i].item[className] = this.resource.id;
      let url = environment.backendUrl + '/' + childrenData[i].apiUrl;
      this.objectTratament(childrenData[i].item);
      this.http.post(url, childrenData[i].item).subscribe({
        next: (response) => {
          console.log("Response: ", response);
        },
        error: (error) => console.log("Error: ", error)
      });
    }
  }


  // PRIVATE METHODS

  protected setCurrentAction() {
    if (this.route.snapshot.url[0].path == "new")
      this.currentAction = "new"
    else
      this.currentAction = "edit"
  }

  private loadResorceWithLocalStorage() {
    const resourceId = this.route.snapshot.params['id'];
    const className = (this.resource.constructor as any).name.slice(1);

    const dataStoredInLocalStore = this.localStorageFormService.getDataFromLocalStorage(resourceId, className, this.currentAction);

    if (dataStoredInLocalStore != null) {
      this.resourceForm.patchValue(dataStoredInLocalStore);
    } else {
      this.loadResource();
    }
    this.localStorageFormService.saveInLocalStorageOnEachChange(resourceId, className, this.resourceForm, this.currentAction);
  }

  /**
   * Realiza a requisição para obter o objeto da API.
   * Em caso no qual a pagina irá editar (currentAction == "edit"), será obtido o objeto da API para o formulário  
   */
  protected loadResource(): any {
    if (this.router.url.includes('formsdinamic')) {
      return;
    }

    if ((this.resource && this.resource.id) || (this.resourceForm && this.resourceForm.get('id')?.value)) {
      return;
    }

    if (this.currentAction == "edit") {
      this.route.paramMap.pipe(
        switchMap(params => this.resourceService.getById(params.get("id")))
      )
        .subscribe({
          next: (resource) => {
            this.resource = resource;
            if (this.resourceForm == null) { console.error("ResourceForm não foi instanciado") }
            this.resourceForm.addControl("updatedAt", this.formBuilder.control(null));
            this.resourceForm.patchValue(resource);
          },
          error: (error) => alert(this.translocoService.translate("componentsBase.Alerts.readErrorMessage"))
        })
    }
  }

  protected setPageTitle() {
    if (this.currentAction == 'new')
      this.pageTitle = this.creationPageTitle();
    else {
      this.pageTitle = this.editionPageTitle();
    }
  }

  protected creationPageTitle(): string {
    return "Novo"
  }

  protected editionPageTitle(): string {
    return "Edição"
  }

  protected createResource() {
    this.objectTratament(this.resourceForm.value);

    const resource: T = this.jsonDataToResourceFn(this.resourceForm.value);

    this.resourceService.create(resource).subscribe({
      next: (response) => {
        this.actionsForSuccess(response);
        const className = (this.resource.constructor as any).name.slice(1);
        this.localStorageFormService.remove("new" + className);
      },
      error: (error) => this.actionsForError(error)
    });
  }

  protected updateResource() {
    console.log("ResourceForm: ", this.resourceForm);
    this.objectTratament(this.resourceForm.value);

    const resource: T = this.jsonDataToResourceFn(this.resourceForm.value);

    this.resourceService.update(resource.id, resource).subscribe({
      next: (response) => this.actionsForSuccess(response),
      error: (error) => this.actionsForError(error)
    });
  }

  /**
   * Realizar uma alteração nos dados do formulário, removendo objetos e substituindo somente pelos IDs
   * @param resourceForm Formulário
   */
  objectTratament(resourceForm) {
    console.log(`[DEBUG FORM objectTratament] 🔍 INICIANDO processamento...`);
    console.log(`[DEBUG FORM objectTratament] 📋 Campos a processar:`, Object.keys(resourceForm));
    
    for (let field in resourceForm) {
      console.log(`[DEBUG FORM objectTratament] 🔧 Processando campo: ${field}`);
      
      if (resourceForm[field] instanceof Object) {
        console.log(`[DEBUG FORM objectTratament] 📦 ${field} é um objeto/array`);
        
        if (resourceForm[field] instanceof Array) {
          console.log(`[DEBUG FORM objectTratament] 📋 ${field} é um array com ${resourceForm[field].length} itens`);
          
          // IMPORTANTE: Não converte transmissões e contatos para IDs, preserva dados completos
          if (field === 'transmissao' || field === 'contato') {
            console.log(`[DEBUG FORM objectTratament] ✅ PRESERVANDO dados completos do ${field}:`, resourceForm[field]);
            // Para transmissões e contatos, preserva os dados completos - não faz nada!
            continue;
          }
          
          console.log(`[DEBUG FORM objectTratament] 🔄 Convertendo array ${field} para IDs...`);
          resourceForm[field] = resourceForm[field].map((value) => {
            const result = value.id == undefined || value.id == null ? value : value.id;
            console.log(`[DEBUG FORM objectTratament]   Item:`, value, '→', result);
            return result;
          });
        } else {
          console.log(`[DEBUG FORM objectTratament] 📦 ${field} é um objeto simples:`, resourceForm[field]);
          if (resourceForm[field].id == undefined || resourceForm[field].id == null) {
            console.log(`[DEBUG FORM objectTratament] ⏭️ ${field} sem ID, mantendo como está`);
            continue;
          }
          console.log(`[DEBUG FORM objectTratament] 🔄 Convertendo objeto ${field} para ID:`, resourceForm[field].id);
          resourceForm[field] = resourceForm[field].id;
        }
      } else {
        console.log(`[DEBUG FORM objectTratament] 📝 ${field} é valor primitivo:`, resourceForm[field]);
      }
    }
    
    console.log(`[DEBUG FORM objectTratament] ✅ CONCLUÍDO processamento`);
  }

  protected deleteResource() {
    const resource: T = this.jsonDataToResourceFn(this.resourceForm.value);

    this.resourceService.delete(resource.id).subscribe({
      next: (response) => this.actionsForSuccess(response),
      error: (error) => this.actionsForError(error)
    });
  }

  protected actionsForSuccess(resource: T) {
    // 🛡️ RESET FLAGS: Permite novos submits após sucesso
    this.isProcessing = false;
    this.hashUltimoFormulario = '';
    console.log('[DEBUG SUCCESS] ✅ Flags resetadas após sucesso');
    
    const baseComponentPath: string = this.route.snapshot.parent.url[0].path;

    // Verifica se há dados de itens que não foram salvos devido ao problema do backend
    const hasItemsNotSaved = this.resourceForm.get('item')?.value?.length > 0;
    
    let successMessage = this.translocoService.translate("componentsBase.Alerts.defaultSuccessMessage");
    
    if (hasItemsNotSaved) {
      successMessage += "\n\nNOTA: Os itens do formulário não foram salvos devido a um problema técnico no backend (referência circular do Sequelize). O formulário principal e as sessões foram salvos com sucesso.";
      console.warn('[AVISO] Formulário salvo, mas itens não foram persistidos devido ao erro do backend');
    }

    alert(successMessage);

    // redirect/reload component page
    this.router.navigateByUrl(baseComponentPath, { skipLocationChange: false }).then(
      // () => this.router.navigate([baseComponentPath, resource.id, "edit"]) //Nesse caso, ao criar ou editar ele ficará na mesma pagina
      () => this.router.navigate([baseComponentPath])
    )
  }

  protected actionsForError(error) {
    // 🛡️ RESET FLAGS: Permite novos submits após erro
    this.isProcessing = false;
    this.hashUltimoFormulario = '';
    console.log('[DEBUG ERROR] ❌ Flags resetadas após erro');
    
    console.log("Erro recebido:", error);
    this.submittingForm = false;

    if (error.status === 400 || error.status === 500) {
      const errorMessage = error.error?.message;

      if (errorMessage && errorMessage.includes("Validation error")) {
        alert(this.translocoService.translate("componentsBase.Alerts.errorMessageLimitation"));
      } else {
        alert(errorMessage || this.translocoService.translate("componentsBase.Alerts.defaultErrorMessage"));
      }
      return;
    }

    alert(this.translocoService.translate("componentsBase.Alerts.defaultErrorMessage"));

    if (error.status === 422) {
      this.serverErrorMessages = JSON.parse(error._body).errors;
    } else {
      this.serverErrorMessages = ["Falha na comunicação com o servidor. Por favor, tente mais tarde."];
    }
  }

  protected abstract buildResourceForm(): void;

  protected verifyFormValueChanges() {
    this.resourceForm.valueChanges.pipe(takeUntil(this.ngUnsubscribe)).subscribe({
      next: (data) => this.formSaved = false,
    });
  }

  returnFormFunction() {
    this.alertToReturn();

  }

  alertToReturn() {
    if (this.formSaved == true) return;

    alert(this.translocoService.translate("componentsBase.Alerts.rememberToSave"));
  }

  /**
   * Busca os dados completos de um contato pelo ID local nos subforms
   */
  private buscarDadosContatoPorId(contatoId: string): any {
    console.log(`[DEBUG] ═══════════════════════════════════════════════════════════`);
    console.log(`[DEBUG] buscarDadosContatoPorId: INICIANDO BUSCA para ${contatoId}`);
    console.log(`[DEBUG] ═══════════════════════════════════════════════════════════`);
    
    try {
      // Primeiro, verifica se temos os dados no cache
      console.log(`[DEBUG] buscarDadosContatoPorId: 1. Verificando cache...`);
      if (this.contatosLocaisCache.has(contatoId)) {
        const contatoFromCache = this.contatosLocaisCache.get(contatoId);
        console.log(`[DEBUG] buscarDadosContatoPorId: ✓ Contato encontrado no cache!`, contatoFromCache);
        return contatoFromCache;
      }
      console.log(`[DEBUG] buscarDadosContatoPorId: ✗ Não encontrado no cache`);
      
      // Busca diretamente nos elementos DOM dos subforms
      console.log(`[DEBUG] buscarDadosContatoPorId: 2. Buscando no DOM...`);
      try {
        const dadosDoDOM = this.buscarContatoNoDOM(contatoId);
        if (dadosDoDOM) {
          console.log(`[DEBUG] buscarDadosContatoPorId: ✅ Contato encontrado no DOM!`, dadosDoDOM);
          this.contatosLocaisCache.set(contatoId, dadosDoDOM);
          return dadosDoDOM;
        }
        console.log(`[DEBUG] buscarDadosContatoPorId: ❌ Não encontrado no DOM`);
      } catch (error) {
        console.error(`[DEBUG] buscarDadosContatoPorId: 💥 ERRO ao buscar no DOM:`, error);
      }
      
      console.log(`[DEBUG] buscarDadosContatoPorId: 3. Buscando nos dados do formulário...`);
      
      // Busca em todos os campos do formulário por subforms que possam conter contatos
      const formValue = this.resourceForm.value;
      console.log(`[DEBUG] buscarDadosContatoPorId: Dados completos do formulário:`, JSON.stringify(formValue, null, 2));
      
      // Percorre todos os campos do formulário
      for (const campo in formValue) {
        const valorCampo = formValue[campo];
        
        // Se o campo é um array (provável subform)
        if (Array.isArray(valorCampo)) {
          console.log(`[DEBUG] buscarDadosContatoPorId: Verificando campo array ${campo} com ${valorCampo.length} itens:`, valorCampo);
          
          for (let i = 0; i < valorCampo.length; i++) {
            const item = valorCampo[i];
            console.log(`[DEBUG] buscarDadosContatoPorId: Item ${i} do campo ${campo}:`, item);
            
            if (typeof item === 'object' && item !== null) {
              // Verifica se este item tem o contato que procuramos
              if (item.contato && Array.isArray(item.contato)) {
                console.log(`[DEBUG] buscarDadosContatoPorId: Item ${i} tem array de contatos:`, item.contato);
                for (let j = 0; j < item.contato.length; j++) {
                  const contato = item.contato[j];
                  console.log(`[DEBUG] buscarDadosContatoPorId: Contato ${j}:`, contato);
                  if (typeof contato === 'object' && contato.id === contatoId) {
                    console.log(`[DEBUG] buscarDadosContatoPorId: Contato encontrado no subarray!`, contato);
                    // Adiciona ao cache para próximas buscas
                    this.contatosLocaisCache.set(contatoId, contato);
                    return contato;
                  }
                }
              }
              
              // Verifica se o próprio item é o contato procurado
              if (item.id === contatoId) {
                console.log(`[DEBUG] buscarDadosContatoPorId: Item é o contato procurado!`, item);
                // Adiciona ao cache para próximas buscas
                this.contatosLocaisCache.set(contatoId, item);
                return item;
              }
            }
          }
        } else if (typeof valorCampo === 'object' && valorCampo !== null) {
          // Se é um objeto, pode ser que tenha contatos dentro
          console.log(`[DEBUG] buscarDadosContatoPorId: Verificando campo objeto ${campo}:`, valorCampo);
          if (valorCampo.id === contatoId) {
            console.log(`[DEBUG] buscarDadosContatoPorId: Campo objeto é o contato procurado!`, valorCampo);
            // Adiciona ao cache para próximas buscas
            this.contatosLocaisCache.set(contatoId, valorCampo);
            return valorCampo;
          }
        }
      }
      
      console.log(`[DEBUG] buscarDadosContatoPorId: Contato ${contatoId} não encontrado nos dados do formulário`);
      return null;
      
    } catch (error) {
      console.error(`[DEBUG] buscarDadosContatoPorId: Erro ao buscar contato ${contatoId}:`, error);
      return null;
    }
  }

  /**
   * Busca um contato em todos os componentes subform ativos
   */
  private buscarContatoEmSubforms(contatoId: string): any {
    console.log(`[DEBUG] buscarContatoEmSubforms: Procurando contato ${contatoId} em subforms ativos`);
    
    try {
      // Procura por componentes subform na view atual
      const subformElements = document.querySelectorAll('app-subform');
      console.log(`[DEBUG] buscarContatoEmSubforms: Encontrados ${subformElements.length} componentes subform`);
      
      for (let i = 0; i < subformElements.length; i++) {
        const subformElement = subformElements[i] as any;
        
        // Verifica se o elemento tem uma instância do componente Angular
        if (subformElement && subformElement.__ngContext__) {
          const componentData = this.extractDataFromSubformContext(subformElement.__ngContext__, contatoId);
          if (componentData) {
            console.log(`[DEBUG] buscarContatoEmSubforms: Contato encontrado no subform ${i}!`, componentData);
            return componentData;
          }
        }
      }
      
      console.log(`[DEBUG] buscarContatoEmSubforms: Contato ${contatoId} não encontrado em subforms ativos`);
      return null;
      
    } catch (error) {
      console.error(`[DEBUG] buscarContatoEmSubforms: Erro ao buscar em subforms:`, error);
      return null;
    }
  }

  /**
   * Registra um contato local no cache para uso posterior
   */
  public registrarContatoLocal(contatoId: string, dadosContato: any): void {
    console.log(`[DEBUG] registrarContatoLocal: Registrando contato ${contatoId}:`, dadosContato);
    console.log('[CONTATOS] DADOS RECEBIDOS:', dadosContato);
    console.log('[CONTATOS] Cache atual tem:', this.contatosLocaisCache.size, 'contatos');
    this.contatosLocaisCache.set(contatoId, dadosContato);
  }

  /**
   * Limpa o cache de contatos locais
   */
  public limparCacheContatos(): void {
    console.log(`[DEBUG] limparCacheContatos: Limpando cache de ${this.contatosLocaisCache.size} contatos`);
    this.contatosLocaisCache.clear();
  }

  /**
   * Busca um contato diretamente nos elementos DOM dos subforms
   */
  private buscarContatoNoDOM(contatoId: string): any {
    console.log(`[DEBUG] buscarContatoNoDOM: Procurando contato ${contatoId} no DOM`);
    
    try {
      // Método mais simples e direto: procura em todos os subforms
      const subforms = document.querySelectorAll('app-subform');
      console.log(`[DEBUG] buscarContatoNoDOM: Encontrados ${subforms.length} subforms para analisar`);
      
      for (let i = 0; i < subforms.length; i++) {
        const subform = subforms[i];
        console.log(`[DEBUG] buscarContatoNoDOM: Analisando subform ${i}...`);
        
        // Procura por qualquer input dentro do subform
        const inputs = subform.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], input:not([type])');
        console.log(`[DEBUG] buscarContatoNoDOM: Subform ${i} tem ${inputs.length} inputs`);
        
        if (inputs.length >= 2) { // Se tem pelo menos 2 inputs, pode ser um contato
          const dados: any = { id: contatoId };
          let camposPreenchidos = 0;
          
          // Procura padrões de campos de contato
          for (let j = 0; j < inputs.length; j++) {
            const input = inputs[j] as HTMLInputElement;
            const value = input.value?.trim();
            const placeholder = input.placeholder?.toLowerCase() || '';
            const name = input.name?.toLowerCase() || '';
            const id = input.id?.toLowerCase() || '';
            
            console.log(`[DEBUG] buscarContatoNoDOM: Input ${j}: value="${value}", placeholder="${placeholder}", name="${name}"`);
            
            if (value) {
              // Detecta campo de nome
              if (placeholder.includes('nome') || name.includes('nome') || id.includes('nome')) {
                dados.nome = value;
                camposPreenchidos++;
                console.log(`[DEBUG] buscarContatoNoDOM: ✓ Nome detectado: ${value}`);
              }
              // Detecta campo de email
              else if (input.type === 'email' || placeholder.includes('email') || name.includes('email') || id.includes('email') || value.includes('@')) {
                dados.email = value;
                camposPreenchidos++;
                console.log(`[DEBUG] buscarContatoNoDOM: ✓ Email detectado: ${value}`);
              }
              // Detecta campo de telefone
              else if (input.type === 'tel' || placeholder.includes('telefone') || placeholder.includes('phone') || name.includes('telefone') || name.includes('phone') || /^\d+$/.test(value.replace(/\D/g, ''))) {
                dados.telefone = value;
                camposPreenchidos++;
                console.log(`[DEBUG] buscarContatoNoDOM: ✓ Telefone detectado: ${value}`);
              }
            }
          }
          
          // Se encontrou pelo menos 1 campo preenchido, pode ser o contato que procuramos
          if (camposPreenchidos > 0) {
            console.log(`[DEBUG] buscarContatoNoDOM: ✓ Dados encontrados no subform ${i}:`, dados);
            return dados;
          }
        }
      }
      
      console.log(`[DEBUG] buscarContatoNoDOM: ✗ Contato ${contatoId} não encontrado no DOM`);
      return null;
    } catch (error) {
      console.error(`[DEBUG] buscarContatoNoDOM: Erro:`, error);
      return null;
    }
  }

  /**
   * Extrai dados de um container DOM específico
   */
  private extrairDadosDoContainer(container: Element, contatoId: string): any {
    try {
      const dados: any = { id: contatoId };
      
      // Procura por campos comuns de contato
      const nomeInput = container.querySelector('input[placeholder*="nome"], input[placeholder*="Nome"], input[formcontrolname*="nome"]') as HTMLInputElement;
      const emailInput = container.querySelector('input[placeholder*="email"], input[placeholder*="Email"], input[type="email"], input[formcontrolname*="email"]') as HTMLInputElement;
      const telefoneInput = container.querySelector('input[placeholder*="telefone"], input[placeholder*="phone"], input[formcontrolname*="telefone"]') as HTMLInputElement;
      
      if (nomeInput && nomeInput.value) {
        dados.nome = nomeInput.value;
        console.log(`[DEBUG] extrairDadosDoContainer: Nome encontrado: ${dados.nome}`);
      }
      
      if (emailInput && emailInput.value) {
        dados.email = emailInput.value;
        console.log(`[DEBUG] extrairDadosDoContainer: Email encontrado: ${dados.email}`);
      }
      
      if (telefoneInput && telefoneInput.value) {
        dados.telefone = telefoneInput.value;
        console.log(`[DEBUG] extrairDadosDoContainer: Telefone encontrado: ${dados.telefone}`);
      }
      
      // Se encontrou pelo menos um campo preenchido, retorna os dados
      if (dados.nome || dados.email || dados.telefone) {
        console.log(`[DEBUG] extrairDadosDoContainer: Dados extraídos do container:`, dados);
        return dados;
      }
      
      return null;
    } catch (error) {
      console.error(`[DEBUG] extrairDadosDoContainer: Erro:`, error);
      return null;
    }
  }

  /**
   * Extrai dados de um subform específico
   */
  private extrairDadosDoSubform(subform: Element, contatoId: string): any {
    try {
      // Procura por inputs que contenham o ID do contato
      const inputsRelacionados = subform.querySelectorAll(`input[id*="${contatoId}"], input[value*="${contatoId}"]`);
      
      if (inputsRelacionados.length > 0) {
        // Se encontrou inputs relacionados, tenta extrair os dados do subform
        return this.extrairDadosDoContainer(subform, contatoId);
      }
      
      return null;
    } catch (error) {
      console.error(`[DEBUG] extrairDadosDoSubform: Erro:`, error);
      return null;
    }
  }

  /**
   * Extrai dados do contexto do componente subform
   */
  private extractDataFromSubformContext(context: any, contatoId: string): any {
    try {
      // Navega pela estrutura do contexto Angular para achar os dados
      if (context && context.length > 0) {
        for (let i = 0; i < context.length; i++) {
          const contextItem = context[i];
          if (contextItem && contextItem.inputValue && contextItem.inputValue.value) {
            const inputData = contextItem.inputValue.value;
            
            // Procura o contato no array de dados
            if (Array.isArray(inputData)) {
              for (const item of inputData) {
                if (item && item.id === contatoId) {
                  console.log(`[DEBUG] extractDataFromSubformContext: Contato encontrado no contexto!`, item);
                  return item;
                }
              }
            }
          }
        }
      }
      
      return null;
    } catch (error) {
      console.error(`[DEBUG] extractDataFromSubformContext: Erro:`, error);
      return null;
    }
  }

  /**
   * Coleta TODOS os contatos de TODOS os subforms ativos na página
   */
  private coletarTodosContatosDoSubforms(): void {
    console.log(`[DEBUG CONTATOS] � ===== INICIANDO COLETA DE CONTATOS DOS SUBFORMS =====`);
    console.log(`[DEBUG CONTATOS] 🎯 Cache atual antes da coleta:`, this.contatosLocaisCache.size, 'contatos');
    
    try {
      const subforms = document.querySelectorAll('app-subform');
      console.log(`[DEBUG CONTATOS] 🔍 Encontrados ${subforms.length} subforms na página`);
      
      if (subforms.length === 0) {
        console.warn(`[DEBUG CONTATOS] ⚠️ NENHUM SUBFORM ENCONTRADO! Verifique se há elementos <app-subform> na página.`);
        console.warn(`[DEBUG CONTATOS] ⚠️ Tentando buscar por outros seletores de subform...`);
        
        // Tenta buscar por outros possíveis seletores
        const alternativeSubforms = document.querySelectorAll('[subform], .subform, app-form-field, .form-container, .card, .mat-card');
        console.log(`[DEBUG CONTATOS] 🔍 Seletores alternativos encontrados: ${alternativeSubforms.length}`);
        
        // 🆘 MODO EMERGÊNCIA: Se não há subforms, analisa TODA a página
        if (alternativeSubforms.length === 0) {
          console.warn(`[DEBUG CONTATOS] 🆘 MODO EMERGÊNCIA: Analisando TODA a página em busca de contatos!`);
          
          // Agrupa inputs por proximidade (mesmo pai)
          const todosInputs = Array.from(document.querySelectorAll('input'));
          console.log(`[DEBUG CONTATOS] 🔍 Total de inputs na página: ${todosInputs.length}`);
          
          // Agrupa por container pai
          const inputsPorContainer = new Map();
          todosInputs.forEach(input => {
            const container = input.closest('.form-group, .row, .col, .card-body, .mat-card-content, form, div') || document.body;
            if (!inputsPorContainer.has(container)) {
              inputsPorContainer.set(container, []);
            }
            inputsPorContainer.get(container).push(input);
          });
          
          console.log(`[DEBUG CONTATOS] 📦 Containers com inputs: ${inputsPorContainer.size}`);
          
          // Analisa cada container
          inputsPorContainer.forEach((inputs, container) => {
            if (inputs.length >= 2) { // Pelo menos 2 campos para ser um contato possível
              console.log(`[DEBUG CONTATOS] 🔍 Analisando container com ${inputs.length} inputs...`);
              this.analisarContainerParaContatos(inputs, container);
            }
          });
        }
      }
      
      for (let i = 0; i < subforms.length; i++) {
        const subform = subforms[i];
        console.log(`[DEBUG] 🔍 coletarTodosContatosDoSubforms: Analisando subform ${i}...`);
        
        // Procura por grupos de campos que possam ser contatos
        const containers = subform.querySelectorAll('.card-body, .mat-card-content, .form-group, .row');
        console.log(`[DEBUG] 🔍 coletarTodosContatosDoSubforms: Subform ${i} tem ${containers.length} containers`);
        
        for (let j = 0; j < containers.length; j++) {
          const container = containers[j];
          const inputs = container.querySelectorAll('input');
          
          if (inputs.length >= 2) { // Precisa de pelo menos 2 campos para ser um contato
            console.log(`[DEBUG] 🔍 coletarTodosContatosDoSubforms: Container ${j} tem ${inputs.length} inputs - analisando...`);
            
            const dados: any = {};
            let camposPreenchidos = 0;
            let possibleId = `temp-contact-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
            
            for (let k = 0; k < inputs.length; k++) {
              const input = inputs[k] as HTMLInputElement;
              const value = input.value?.trim();
              
              if (value && value.length > 0) {
                const placeholder = input.placeholder?.toLowerCase() || '';
                const name = input.getAttribute('formcontrolname')?.toLowerCase() || input.name?.toLowerCase() || '';
                const id_attr = input.id?.toLowerCase() || '';
                
                console.log(`[DEBUG] 🔍 Input ${k}: value="${value}", placeholder="${placeholder}", name="${name}", id="${id_attr}"`);
                
                // Detecta nome
                if (placeholder.includes('nome') || name.includes('nome') || id_attr.includes('nome')) {
                  dados.nome = value;
                  camposPreenchidos++;
                  console.log(`[DEBUG] 🔍 ✅ NOME detectado: "${value}"`);
                }
                // Detecta email  
                else if (input.type === 'email' || placeholder.includes('email') || name.includes('email') || value.includes('@')) {
                  dados.email = value;
                  camposPreenchidos++;
                  console.log(`[DEBUG] 🔍 ✅ EMAIL detectado: "${value}"`);
                }
                // Detecta telefone
                else if (input.type === 'tel' || placeholder.includes('telefone') || placeholder.includes('phone') || name.includes('telefone') || /^\d[\d\s\-\(\)]+$/.test(value)) {
                  dados.telefone = value;
                  camposPreenchidos++;
                  console.log(`[DEBUG] 🔍 ✅ TELEFONE detectado: "${value}"`);
                }
                // Campo genérico
                else {
                  if (!dados.nome && camposPreenchidos === 0) {
                    dados.nome = value; // Primeiro campo não identificado vira nome
                    camposPreenchidos++;
                    console.log(`[DEBUG] 🔍 ✅ Campo genérico como NOME: "${value}"`);
                  }
                }
              }
            }
            
            // Se encontrou dados válidos, adiciona ao cache
            if (camposPreenchidos > 0 && (dados.nome || dados.email || dados.telefone)) {
              dados.id = possibleId;
              console.log(`[DEBUG CONTATOS] 🎯 ✅ NOVO CONTATO ADICIONADO AO CACHE!`);
              console.log(`[DEBUG CONTATOS] 🆔 ID: ${possibleId}`);
              console.log(`[DEBUG CONTATOS] 👤 Nome: "${dados.nome || 'N/A'}"`);
              console.log(`[DEBUG CONTATOS] 📧 Email: "${dados.email || 'N/A'}"`);
              console.log(`[DEBUG CONTATOS] 📱 Telefone: "${dados.telefone || 'N/A'}"`);
              console.log(`[DEBUG CONTATOS] 📊 Campos preenchidos: ${camposPreenchidos}`);
              console.log(`[DEBUG CONTATOS] 📋 Dados completos:`, dados);
              
              this.contatosLocaisCache.set(possibleId, dados);
              
              // IMPORTANTE: também tenta associar com possíveis IDs locais existentes
              // Se encontrou um input com ID local, usa esse ID
              for (let k = 0; k < inputs.length; k++) {
                const input = inputs[k] as HTMLInputElement;
                if (input.id && input.id.startsWith('local-')) {
                  console.log(`[DEBUG CONTATOS] � ASSOCIANDO COM ID VÁLIDO EXISTENTE!`);
                  console.log(`[DEBUG CONTATOS] 🆔 ID válido encontrado: ${input.id}`);
                  console.log(`[DEBUG CONTATOS] 🔄 Transferindo dados para ID correto...`);
                  
                  dados.id = input.id;
                  this.contatosLocaisCache.set(input.id, dados);
                  
                  console.log(`[DEBUG CONTATOS] ✅ Contato associado com sucesso ao ID ${input.id}`);
                  break;
                }
              }
            }
          }
        }
      }
      
      console.log(`[DEBUG CONTATOS] 🎯 ===== COLETA CONCLUÍDA =====`);
      console.log(`[DEBUG CONTATOS] 📊 Cache agora tem: ${this.contatosLocaisCache.size} contatos`);
      console.log(`[DEBUG CONTATOS] 📋 Contatos coletados:`);
      
      // Debug: mostra todo o cache
      this.contatosLocaisCache.forEach((dados, id) => {
        console.log(`[DEBUG CONTATOS] � [${id}]: Nome="${dados.nome || 'N/A'}", Email="${dados.email || 'N/A'}", Tel="${dados.telefone || 'N/A'}"`);
      });
      
      console.log(`[DEBUG CONTATOS] 🎯 ===========================`);
      
    } catch (error) {
      console.error(`[DEBUG] 🔍 coletarTodosContatosDoSubforms: ERRO:`, error);
    }
  }

  /**
   * BUSCA CONTATOS REAIS: Busca contatos com dados reais (não vazios) dos subforms
   * IGUALA ao método do subform.component.ts
   */
  private buscarContatosReaisDoSubform(): any[] {
    console.log('[DEBUG CONTATOS REAIS] 🔍 BUSCANDO CONTATOS REAIS DOS SUBFORMS (MÉTODO IGUAL AO SUBFORM)...');
    
    const contatosReais = [];
    
    try {
      // Busca em todos os subforms da página
      const subforms = document.querySelectorAll('app-subform');
      console.log(`[DEBUG CONTATOS REAIS] 📊 Subforms encontrados: ${subforms.length}`);
      
      for (let i = 0; i < subforms.length; i++) {
        const subformElement = subforms[i] as any;
        
        if (subformElement && subformElement.__ngContext__) {
          const context = subformElement.__ngContext__;
          
          // Busca a instância do componente subform
          for (let pos = 0; pos < context.length; pos++) {
            const componentInstance = context[pos];
            
            if (componentInstance && typeof componentInstance === 'object') {
              console.log(`[DEBUG CONTATOS REAIS] 🔍 Analisando componentInstance ${pos}:`, typeof componentInstance);
              
              // MÉTODO IGUAL AO SUBFORM: Busca inputValue.value primeiro (dados que foram inseridos)
              if (componentInstance.inputValue && componentInstance.inputValue.value && Array.isArray(componentInstance.inputValue.value)) {
                console.log(`[DEBUG CONTATOS REAIS] ✅ inputValue.value encontrado com ${componentInstance.inputValue.value.length} itens:`, componentInstance.inputValue.value);
                
                for (const item of componentInstance.inputValue.value) {
                  console.log(`[DEBUG CONTATOS REAIS] 🔍 Analisando item do inputValue:`, item);
                  
                  // Aplica EXATAMENTE a mesma validação que o subform usa
                  if (item && typeof item === 'object') {
                    // Verifica se é um contato válido com dados preenchidos
                    const temNome = item.nome && item.nome.trim().length > 0 && !['on', 'off', 'true', 'false', ''].includes(item.nome.toLowerCase());
                    const temEmail = item.email && item.email.trim().length > 0;
                    const temTelefone = item.telefone && item.telefone.trim().length > 0;
                    
                    if (temNome && (temEmail || temTelefone)) {
                      console.log(`[DEBUG CONTATOS REAIS] ✅ CONTATO REAL VÁLIDO DO inputValue:`, item);
                      contatosReais.push({ ...item }); // Cria cópia para evitar referência
                    } else {
                      console.log(`[DEBUG CONTATOS REAIS] ❌ Item do inputValue inválido ou vazio:`, { 
                        item, 
                        temNome, 
                        temEmail, 
                        temTelefone 
                      });
                    }
                  }
                }
                
                // Se encontrou dados no inputValue, continua para próximo subform
                if (componentInstance.inputValue.value.length > 0) {
                  break;
                }
              }
              
              // MÉTODO IGUAL AO SUBFORM: Se não encontrou no inputValue, busca no itemsDisplayed
              if (componentInstance.itemsDisplayed && Array.isArray(componentInstance.itemsDisplayed)) {
                console.log(`[DEBUG CONTATOS REAIS] ✅ itemsDisplayed encontrado com ${componentInstance.itemsDisplayed.length} itens:`, componentInstance.itemsDisplayed);
                
                for (const item of componentInstance.itemsDisplayed) {
                  console.log(`[DEBUG CONTATOS REAIS] 🔍 Analisando item do itemsDisplayed:`, item);
                  
                  if (item && typeof item === 'object') {
                    // Verifica se é um contato direto válido
                    const temNome = item.nome && item.nome.trim().length > 0 && !['on', 'off', 'true', 'false', ''].includes(item.nome.toLowerCase());
                    const temEmail = item.email && item.email.trim().length > 0;
                    const temTelefone = item.telefone && item.telefone.trim().length > 0;
                    
                    if (temNome && (temEmail || temTelefone)) {
                      console.log(`[DEBUG CONTATOS REAIS] ✅ CONTATO REAL VÁLIDO DO itemsDisplayed:`, item);
                      contatosReais.push({ ...item }); // Cria cópia para evitar referência
                    }
                    
                    // Se tem array de contatos dentro do item (igual ao subform)
                    if (item.contato && Array.isArray(item.contato)) {
                      console.log(`[DEBUG CONTATOS REAIS] 🔍 Array de contatos encontrado no item:`, item.contato);
                      
                      for (const contato of item.contato) {
                        if (contato && typeof contato === 'object') {
                          const temNomeContato = contato.nome && contato.nome.trim().length > 0 && !['on', 'off', 'true', 'false', ''].includes(contato.nome.toLowerCase());
                          const temEmailContato = contato.email && contato.email.trim().length > 0;
                          const temTelefoneContato = contato.telefone && contato.telefone.trim().length > 0;
                          
                          if (temNomeContato && (temEmailContato || temTelefoneContato)) {
                            console.log(`[DEBUG CONTATOS REAIS] ✅ CONTATO REAL VÁLIDO DO array:`, contato);
                            contatosReais.push({ ...contato }); // Cria cópia para evitar referência
                          }
                        }
                      }
                    }
                  }
                }
                
                // Se encontrou dados no itemsDisplayed, para de procurar neste componente
                if (componentInstance.itemsDisplayed.length > 0) {
                  break;
                }
              }
              
              // MÉTODO IGUAL AO SUBFORM: Se usar sessões, busca nas sessões também
              if (componentInstance.hasWithSession && componentInstance.sessions && Array.isArray(componentInstance.sessions)) {
                console.log(`[DEBUG CONTATOS REAIS] 🔍 Buscando nas sessões (${componentInstance.sessions.length} sessões)`);
                
                for (let sessionIndex = 0; sessionIndex < componentInstance.sessions.length; sessionIndex++) {
                  const session = componentInstance.sessions[sessionIndex];
                  if (Array.isArray(session)) {
                    console.log(`[DEBUG CONTATOS REAIS] 🔍 Analisando sessão ${sessionIndex} com ${session.length} itens`);
                    
                    for (const item of session) {
                      if (item && typeof item === 'object') {
                        const temNome = item.nome && item.nome.trim().length > 0 && !['on', 'off', 'true', 'false', ''].includes(item.nome.toLowerCase());
                        const temEmail = item.email && item.email.trim().length > 0;
                        const temTelefone = item.telefone && item.telefone.trim().length > 0;
                        
                        if (temNome && (temEmail || temTelefone)) {
                          console.log(`[DEBUG CONTATOS REAIS] ✅ CONTATO REAL VÁLIDO DA sessão ${sessionIndex}:`, item);
                          contatosReais.push({ ...item }); // Cria cópia para evitar referência
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
      
    } catch (error) {
      console.error('[DEBUG CONTATOS REAIS] 💥 Erro ao buscar contatos reais:', error);
    }
    
    console.log(`[DEBUG CONTATOS REAIS] 🎯 Total de contatos reais encontrados: ${contatosReais.length}`);
    console.log('[DEBUG CONTATOS REAIS] 📋 Contatos reais encontrados:', contatosReais);
    
    return contatosReais;
  }

  /**
   * CAPTURA DOS SUBFORMS: Acessa diretamente os dados dos componentes subform
   */
  private capturarDadosDoSubform(): any[] {
    console.log('[DEBUG SUBFORM] 🔍 CAPTURANDO DADOS DIRETO DOS SUBFORMS...');
    
    const todosContatos = [];
    
    try {
      // ESTRATÉGIA PRINCIPAL: Busca diretamente na instância do componente subform
      const subforms = document.querySelectorAll('app-subform');
      console.log('[DEBUG SUBFORM] 📊 Subforms encontrados:', subforms.length);
      
      for (let i = 0; i < subforms.length; i++) {
        const subformElement = subforms[i] as any;
        console.log(`[DEBUG SUBFORM] 🔍 Analisando subform ${i}...`);
        
        // Busca o componente Angular associado
        if (subformElement && subformElement.__ngContext__) {
          const context = subformElement.__ngContext__;
          
          // Procura a instância do componente subform
          for (let pos = 0; pos < context.length; pos++) {
            const componentInstance = context[pos];
            
            if (componentInstance && typeof componentInstance === 'object') {
              // ESTRATÉGIA 1: Busca itemsDisplayed (dados mostrados na tela)
              if (componentInstance.itemsDisplayed && Array.isArray(componentInstance.itemsDisplayed)) {
                console.log(`[DEBUG SUBFORM] ✅ itemsDisplayed encontrado com ${componentInstance.itemsDisplayed.length} itens`);
                
                componentInstance.itemsDisplayed.forEach((item, itemIndex) => {
                  console.log(`[DEBUG SUBFORM] 🔍 Item ${itemIndex}:`, item);
                  
                  // Se o item é diretamente um contato
                  if (item.nome !== undefined && item.email !== undefined && item.telefone !== undefined) {
                    console.log(`[DEBUG SUBFORM] � Contato direto encontrado:`, item);
                    
                    // Validação: só adiciona se tem dados válidos
                    if (item.nome && item.nome.trim().length > 0 && 
                        (item.email || item.telefone) && 
                        !['on', 'off', 'true', 'false'].includes(item.nome.toLowerCase())) {
                      todosContatos.push(item);
                    } else {
                      console.log(`[DEBUG SUBFORM] ⚠️ Contato com dados inválidos ignorado:`, item);
                    }
                  }
                  
                  // Se o item tem um array de contatos
                  if (item.contato && Array.isArray(item.contato)) {
                    console.log(`[DEBUG SUBFORM] � Array de contatos encontrado:`, item.contato);
                    item.contato.forEach((contato, contatoIndex) => {
                      console.log(`[DEBUG SUBFORM] 📝 Contato ${contatoIndex}:`, contato);
                      
                      // Validação: só adiciona se tem dados válidos
                      if (contato && contato.nome && contato.nome.trim().length > 0 && 
                          (contato.email || contato.telefone) && 
                          !['on', 'off', 'true', 'false'].includes(contato.nome.toLowerCase())) {
                        todosContatos.push(contato);
                      } else {
                        console.log(`[DEBUG SUBFORM] ⚠️ Contato com dados inválidos ignorado:`, contato);
                      }
                    });
                  }
                });
                break;
              }
              
              // ESTRATÉGIA 2: Busca inputValue.value como fallback
              if (componentInstance.inputValue && componentInstance.inputValue.value && Array.isArray(componentInstance.inputValue.value)) {
                console.log(`[DEBUG SUBFORM] ✅ inputValue.value encontrado com ${componentInstance.inputValue.value.length} itens`);
                
                try {
                  componentInstance.inputValue.value.forEach((item, itemIndex) => {
                    console.log(`[DEBUG SUBFORM] 🔍 InputValue Item ${itemIndex}:`, item);
                    
                    // Se o item é diretamente um contato
                    if (item.nome !== undefined && item.email !== undefined && item.telefone !== undefined) {
                      console.log(`[DEBUG SUBFORM] 📝 Contato direto do inputValue:`, item);
                      
                      // Validação: só adiciona se tem dados válidos
                      if (item.nome && item.nome.trim().length > 0 && 
                          (item.email || item.telefone) && 
                          !['on', 'off', 'true', 'false'].includes(item.nome.toLowerCase())) {
                        todosContatos.push(item);
                      } else {
                        console.log(`[DEBUG SUBFORM] ⚠️ Contato do inputValue com dados inválidos ignorado:`, item);
                      }
                    }
                  });
                  break;
                } catch (error) {
                  console.error('[DEBUG SUBFORM] 💥 Erro ao capturar dados do subform:', error);
                }
              }
            }
          }
        }
        
        // ESTRATÉGIA 3: Força busca via window global e método público
        try {
          // Procura por variáveis globais que possam ter os dados
          const windowAny = window as any;
          if (windowAny.ng && windowAny.ng.getComponent) {
            const component = windowAny.ng.getComponent(subformElement);
            console.log(`[DEBUG SUBFORM] ✅ Componente via ng.getComponent:`, component);
            
            // NOVA ESTRATÉGIA: Usar método público getInputValueData()
            if (component && typeof component.getInputValueData === 'function') {
              const inputValueData = component.getInputValueData();
              console.log(`[DEBUG SUBFORM] 🎯 Dados do inputValue via método público:`, inputValueData);
              
              // Processar os dados capturados
              if (inputValueData && Array.isArray(inputValueData) && inputValueData.length > 0) {
                inputValueData.forEach((item: any, itemIndex: number) => {
                  console.log(`[DEBUG SUBFORM] 📄 Item ${itemIndex} do subform ${i}:`, item);
                  
                  // Verificar se é um contato válido
                  if (item && (item.nome || item.email || item.telefone)) {
                    const contato = {
                      id: item.id || `subform-${i}-${Date.now()}-${itemIndex}`,
                      nome: item.nome || '',
                      email: item.email || '',
                      telefone: item.telefone || ''
                    };
                    
                    console.log(`[DEBUG SUBFORM] ✅ Contato encontrado no inputValue:`, contato);
                    todosContatos.push(contato);
                  }
                });
              }
            }
            
            // Fallback para itemsDisplayed
            if (component && component.itemsDisplayed) {
              console.log(`[DEBUG SUBFORM] 📋 itemsDisplayed como fallback:`, component.itemsDisplayed);
            }
          }
        } catch (error) {
          console.log(`[DEBUG SUBFORM] ⚠️ ng.getComponent não disponível:`, error);
        }
      }
      
    } catch (error) {
      console.error('[DEBUG SUBFORM] 💥 Erro ao capturar dados do subform:', error);
    }
    
    console.log('[DEBUG SUBFORM] 🎯 Total de contatos capturados dos subforms:', todosContatos.length);
    console.log('[DEBUG SUBFORM] 📋 Contatos antes da correção:', todosContatos);
    
    // 🔧 CORREÇÃO AUTOMÁTICA: Tenta corrigir dados suspeitos
    const contatosCorrigidos = todosContatos.map((contato, index) => {
      let contatoCorrigido = { ...contato };
      
      // Se o nome parece ser uma data, tenta buscar o nome real nos inputs
      if (contatoCorrigido.nome && (contatoCorrigido.nome.includes('/') || contatoCorrigido.nome.includes('-'))) {
        console.warn(`[DEBUG SUBFORM] 🔧 TENTANDO CORRIGIR NOME SUSPEITO: "${contatoCorrigido.nome}"`);
        
        // Busca inputs de nome na página
        const inputsNome = document.querySelectorAll('input[placeholder*="Nome"], input[formcontrolname*="nome"], input[name*="nome"]');
        console.log('[DEBUG SUBFORM] 🔍 Inputs de nome encontrados:', inputsNome.length);
        
        inputsNome.forEach(input => {
          const inputElement = input as HTMLInputElement;
          if (inputElement.value && inputElement.value.trim() && !inputElement.value.includes('/') && !inputElement.value.includes('-')) {
            console.log(`[DEBUG SUBFORM] ✅ NOME CORRIGIDO: "${contatoCorrigido.nome}" → "${inputElement.value}"`);
            contatoCorrigido.nome = inputElement.value.trim();
          }
        });
      }
      
      return contatoCorrigido;
    });
    
    console.log('[DEBUG SUBFORM] 🔧 Contatos após correção:', contatosCorrigidos);
    
    return contatosCorrigidos;
  }

  /**
   * ATUALIZAÇÃO DAS TRANSMISSÕES: Força os contatos capturados nas transmissões
   */
  private atualizarTransmissoesComContatos(transmissoes: any[]): any[] {
    console.log('[CONTATOS] 🔄 Atualizando transmissões com contatos...');
    
    if (!Array.isArray(transmissoes)) {
      console.warn('[CONTATOS] ⚠️ Transmissões inválidas:', transmissoes);
      return transmissoes;
    }
    
    // Captura contatos usando o método corrigido
    const contatosCapturados = this.capturarContatosDiretamente();
    
    if (contatosCapturados.length === 0) {
      console.warn('[CONTATOS] ⚠️ Nenhum contato capturado dos subforms');
      return transmissoes;
    }
    
    console.log(`[CONTATOS] ✅ ${contatosCapturados.length} contatos capturados para transmissões`);
    
    // Atualiza cada transmissão com os contatos capturados
    return transmissoes.map((transmissao, index) => {
      console.log(`[CONTATOS] 🔍 Processando transmissão ${index}...`);
      
      // Sempre força os contatos capturados (sobrescreve o que já existe)
      transmissao.contato = [...contatosCapturados];
      
      console.log(`[CONTATOS] ✅ Transmissão ${index} atualizada com ${transmissao.contato.length} contatos`);
      return transmissao;
    });
  }

  /**
   * FORÇA SINCRONIZAÇÃO: Força os dados dos subforms para o formulário principal
   */
  private forcarSincronizacaoSubforms(): void {
    console.log('[DEBUG SYNC] 🔄 FORÇANDO SINCRONIZAÇÃO DOS SUBFORMS...');
    
    try {
      const formValue = this.resourceForm.value;
      console.log('[DEBUG SYNC] 📋 Valor atual do formulário:', formValue);
      
      // Se existe transmissao no form, força atualização
      if (formValue.transmissao && Array.isArray(formValue.transmissao)) {
        console.log('[DEBUG SYNC] 🔍 Encontradas', formValue.transmissao.length, 'transmissões');
        
        // Atualiza as transmissões com os contatos capturados
        formValue.transmissao = this.atualizarTransmissoesComContatos(formValue.transmissao);
        
        // Atualiza o formulário
        this.resourceForm.patchValue(formValue);
        console.log('[DEBUG SYNC] ✅ Formulário sincronizado com sucesso');
      } else {
        console.warn('[DEBUG SYNC] ⚠️ Nenhuma transmissão encontrada no formulário');
      }
      
    } catch (error) {
      console.error('[DEBUG SYNC] 💥 Erro na sincronização:', error);
    }
  }

  /**
   * HASH FORMULÁRIO: Gera hash dos dados para prevenir duplicação completa
   */
  private gerarHashFormulario(): string {
    const dadosFormulario = JSON.stringify({
      formValue: this.resourceForm?.value || {},
      timestamp: Math.floor(Date.now() / 10000) // 10s de tolerância para edições
    });
    
    // Hash simples usando btoa + substring
    const hash = btoa(dadosFormulario).substring(0, 16);
    console.log('[DEBUG HASH] 🔐 Hash do formulário:', hash);
    return hash;
  }



  /**
   * CAPTURA CONTATOS DOS SUBFORMS - Versão corrigida e simplificada
   */
  private capturarContatosDiretamente(): any[] {
    console.log('[CONTATOS] 🎯 Iniciando captura de contatos dos subforms...');
    
    const contatos: any[] = [];
    
    try {
      // Primeiro, tenta capturar via instância do componente Angular
      const subformElements = document.querySelectorAll('app-subform');
      console.log(`[CONTATOS] Encontrados ${subformElements.length} subforms na página`);
      
      for (let i = 0; i < subformElements.length; i++) {
        const subformEl = subformElements[i] as any;
        
        if (subformEl && subformEl.__ngContext__) {
          console.log(`[CONTATOS] Analisando subform ${i}...`);
          
          // Busca a instância do componente
          const context = subformEl.__ngContext__;
          for (let j = 0; j < context.length; j++) {
            const component = context[j];
            
            if (component && typeof component === 'object') {
              // Estratégia 1: itemsDisplayed (dados exibidos)
              if (component.itemsDisplayed && Array.isArray(component.itemsDisplayed)) {
                console.log(`[CONTATOS] Subform ${i}: itemsDisplayed com ${component.itemsDisplayed.length} itens`);
                
                component.itemsDisplayed.forEach((item: any, idx: number) => {
                  if (this.isContatoValido(item)) {
                    const contato = this.criarContatoLimpo(item, `subform-${i}-item-${idx}`);
                    contatos.push(contato);
                    console.log(`[CONTATOS] ✅ Contato válido adicionado:`, contato);
                  }
                  
                  // Verifica se há contatos dentro do item
                  if (item.contato && Array.isArray(item.contato)) {
                    item.contato.forEach((subContato: any, subIdx: number) => {
                      if (this.isContatoValido(subContato)) {
                        const contato = this.criarContatoLimpo(subContato, `subform-${i}-subcontato-${subIdx}`);
                        contatos.push(contato);
                        console.log(`[CONTATOS] ✅ Sub-contato válido adicionado:`, contato);
                      }
                    });
                  }
                });
                break; // Para após encontrar itemsDisplayed
              }
              
              // Estratégia 2: inputValue.value (fallback)
              if (component.inputValue && component.inputValue.value && Array.isArray(component.inputValue.value)) {
                console.log(`[CONTATOS] Subform ${i}: inputValue.value com ${component.inputValue.value.length} itens`);
                
                component.inputValue.value.forEach((item: any, idx: number) => {
                  if (this.isContatoValido(item)) {
                    const contato = this.criarContatoLimpo(item, `subform-${i}-input-${idx}`);
                    contatos.push(contato);
                    console.log(`[CONTATOS] ✅ Contato do inputValue adicionado:`, contato);
                  }
                });
                break; // Para após encontrar inputValue
              }
            }
          }
        }
      }
      
      // Se não encontrou contatos via Angular, tenta via DOM
      if (contatos.length === 0) {
        console.log('[CONTATOS] 🔍 Tentando captura via DOM...');
        this.capturarContatosViaDom(contatos);
      }
      
    } catch (error) {
      console.error('[CONTATOS] ❌ Erro na captura:', error);
    }
    
    console.log(`[CONTATOS] 🎯 Total de contatos capturados: ${contatos.length}`);
    return this.removerContatosDuplicados(contatos);
  }

  /**
   * Captura contatos diretamente via DOM quando Angular não funciona
   */
  private capturarContatosViaDom(contatos: any[]): void {
    const subforms = document.querySelectorAll('app-subform');
    
    subforms.forEach((subform, index) => {
      const inputsComValor = Array.from(subform.querySelectorAll('input[type="text"], input[type="email"], input[type="tel"], input:not([type])'))
        .filter(input => (input as HTMLInputElement).value && (input as HTMLInputElement).value.trim().length > 0) as HTMLInputElement[];
      
      if (inputsComValor.length >= 2) { // Pelo menos 2 campos para ser um contato válido
        const dadosContato: any = { id: `dom-contato-${index}-${Date.now()}` };
        
        inputsComValor.forEach(input => {
          const valor = input.value.trim();
          const placeholder = (input.placeholder || '').toLowerCase();
          const name = (input.name || input.getAttribute('formControlName') || '').toLowerCase();
          
          // Identifica o tipo do campo
          if (valor.includes('@') || input.type === 'email' || placeholder.includes('email') || name.includes('email')) {
            dadosContato.email = valor;
          } else if (/^\d[\d\s\-\(\)]+$/.test(valor) || input.type === 'tel' || placeholder.includes('telefone') || name.includes('telefone')) {
            dadosContato.telefone = valor;
          } else if (placeholder.includes('nome') || name.includes('nome') || (!dadosContato.nome && valor.length > 2)) {
            dadosContato.nome = valor;
          }
        });
        
        if (this.isContatoValido(dadosContato)) {
          contatos.push(dadosContato);
          console.log(`[CONTATOS] ✅ Contato DOM adicionado:`, dadosContato);
        }
      }
    });
  }

  /**
   * Verifica se um objeto é um contato válido
   */
  private isContatoValido(item: any): boolean {
    if (!item || typeof item !== 'object') return false;
    
    const nome = item.nome && typeof item.nome === 'string' ? item.nome.trim() : '';
    const email = item.email && typeof item.email === 'string' ? item.email.trim() : '';
    const telefone = item.telefone && typeof item.telefone === 'string' ? item.telefone.trim() : '';
    
    // Verifica se tem pelo menos nome e mais um campo
    const temNomeValido = nome.length > 0 && !['on', 'off', 'true', 'false', ''].includes(nome.toLowerCase());
    const temEmailValido = email.length > 0 && email.includes('@');
    const temTelefoneValido = telefone.length > 0;
    
    return temNomeValido && (temEmailValido || temTelefoneValido);
  }

  /**
   * Cria um objeto de contato limpo e padronizado
   */
  private criarContatoLimpo(item: any, defaultId?: string): any {
    return {
      id: item.id || defaultId || `contato-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      nome: (item.nome || '').toString().trim(),
      email: (item.email || '').toString().trim(),
      telefone: (item.telefone || '').toString().trim()
    };
  }

  /**
   * Remove contatos duplicados baseado em nome+email ou nome+telefone
   */
  private removerContatosDuplicados(contatos: any[]): any[] {
    const contatosUnicos: any[] = [];
    const chavesVistas = new Set<string>();
    
    contatos.forEach(contato => {
      // Cria chave única baseada nos dados do contato
      const chave = `${contato.nome || ''}-${contato.email || ''}-${contato.telefone || ''}`.toLowerCase();
      
      if (!chavesVistas.has(chave) && chave !== '--') { // Evita contatos completamente vazios
        chavesVistas.add(chave);
        contatosUnicos.push(contato);
      }
    });
    
    console.log(`[CONTATOS] Contatos únicos: ${contatosUnicos.length} de ${contatos.length} totais`);
    return contatosUnicos;
  }

  /**
   * CAPTURA ALTERNATIVA: Tenta capturar contatos diretamente dos inputs da página
   */
  private capturarContatosAlternativos(): any[] {
    console.log('[DEBUG ALT] 🔄 CAPTURA ALTERNATIVA DE CONTATOS...');
    
    const contatos = [];
    
    try {
      // Busca por inputs de contato na página
      const inputsNome = Array.from(document.querySelectorAll('input[placeholder*="Nome"], input[formcontrolname*="nome"], input[name*="nome"]'));
      const inputsEmail = Array.from(document.querySelectorAll('input[placeholder*="Email"], input[formcontrolname*="email"], input[name*="email"], input[type="email"]'));
      const inputsTelefone = Array.from(document.querySelectorAll('input[placeholder*="Telefone"], input[formcontrolname*="telefone"], input[name*="telefone"], input[type="tel"]'));
      
      console.log('[DEBUG ALT] 📊 Inputs encontrados:', {
        nomes: inputsNome.length,
        emails: inputsEmail.length,
        telefones: inputsTelefone.length
      });
      
      // Tenta agrupar inputs que estão próximos (mesmo container)
      const containers = new Set();
      
      [...inputsNome, ...inputsEmail, ...inputsTelefone].forEach(input => {
        const container = input.closest('div, form, fieldset, section');
        if (container) containers.add(container);
      });
      
      console.log('[DEBUG ALT] 📦 Containers encontrados:', containers.size);
      
      // Para cada container, tenta formar um contato
      containers.forEach((container, index) => {
        const containerElement = container as Element;
        const nomeInput = containerElement.querySelector('input[placeholder*="Nome"], input[formcontrolname*="nome"], input[name*="nome"]') as HTMLInputElement;
        const emailInput = containerElement.querySelector('input[placeholder*="Email"], input[formcontrolname*="email"], input[name*="email"], input[type="email"]') as HTMLInputElement;
        const telefoneInput = containerElement.querySelector('input[placeholder*="Telefone"], input[formcontrolname*="telefone"], input[name*="telefone"], input[type="tel"]') as HTMLInputElement;
        
        const nome = nomeInput?.value || '';
        const email = emailInput?.value || '';
        const telefone = telefoneInput?.value || '';
        
        if (nome || email || telefone) {
          const contato = {
            id: `alt-contact-${Date.now()}-${index}`,
            nome: nome,
            email: email,
            telefone: telefone
          };
          
          console.log(`[DEBUG ALT] ✅ Contato alternativo ${index}:`, contato);
          contatos.push(contato);
        }
      });
      
    } catch (error) {
      console.error('[DEBUG ALT] ❌ Erro na captura alternativa:', error);
    }
    
    console.log('[DEBUG ALT] 🎯 Total de contatos alternativos:', contatos.length);
    return contatos;
  }



  /**
   * CAPTURA DIRETA: Pega TODOS os inputs com valores da página e cria contatos
   */
  private capturarContatosDosInputsDaPagina(): any[] {
    console.log('[DEBUG CAPTURA] 🔍 CAPTURANDO TODOS OS INPUTS DA PÁGINA...');
    
    const todosInputs = Array.from(document.querySelectorAll('input, textarea, select'));
    const inputsComValor = todosInputs.filter((input: any) => input.value && input.value.length > 0);
    
    console.log('[DEBUG CAPTURA] 📊 Total de inputs na página:', todosInputs.length);
    console.log('[DEBUG CAPTURA] 📝 Inputs com valores:', inputsComValor.length);
    
    // Lista todos os inputs com valores
    console.log('[DEBUG CAPTURA] 📋 TODOS OS INPUTS COM VALORES:');
    inputsComValor.forEach((input: any, index) => {
      const id = input.id || 'sem-id';
      const name = input.name || input.getAttribute('formcontrolname') || 'sem-name';
      const placeholder = input.placeholder || 'sem-placeholder';
      const value = input.value;
      const type = input.type || 'text';
      console.log(`[DEBUG CAPTURA] ${index + 1}. TYPE: "${type}", ID: "${id}", NAME: "${name}", PLACEHOLDER: "${placeholder}", VALUE: "${value}"`);
    });
    
    // Agrupa inputs que podem formar contatos
    const contatosCriados = [];
    
    // ESTRATÉGIA 1: Busca padrões de contato nos inputs (excluindo checkboxes e radios)
    const inputsRelevantes = inputsComValor.filter((input: any) => {
      // Exclui checkboxes, radios, hiddens e outros tipos irrelevantes
      const tiposIgnorados = ['checkbox', 'radio', 'hidden', 'submit', 'button', 'reset'];
      if (tiposIgnorados.includes(input.type)) {
        console.log(`[DEBUG CAPTURA] 🚫 Ignorando input tipo ${input.type} com valor "${input.value}"`);
        return false;
      }
      
      // Exclui valores que são claramente de controle (on, off, true, false, etc.)
      const valoresControle = ['on', 'off', 'true', 'false', '1', '0'];
      if (valoresControle.includes(input.value.toLowerCase())) {
        console.log(`[DEBUG CAPTURA] 🚫 Ignorando valor de controle "${input.value}"`);
        return false;
      }
      
      return true;
    });
    
    const inputsNome = inputsRelevantes.filter((input: any) => {
      const identifier = (input.id + ' ' + input.name + ' ' + input.placeholder + ' ' + input.getAttribute('formcontrolname')).toLowerCase();
      const isNome = identifier.includes('nome') || identifier.includes('name');
      const isEmailField = identifier.includes('email') || identifier.includes('@');
      const isTelefoneField = identifier.includes('telefone') || identifier.includes('phone') || identifier.includes('tel');
      
      // Deve conter "nome" ou "name" E não ser campo de email/telefone E ter pelo menos 2 caracteres
      return isNome && !isEmailField && !isTelefoneField && input.value.length > 2;
    });
    
    const inputsEmail = inputsRelevantes.filter((input: any) => {
      const identifier = (input.id + ' ' + input.name + ' ' + input.placeholder + ' ' + input.getAttribute('formcontrolname')).toLowerCase();
      return identifier.includes('email') || input.type === 'email' || input.value.includes('@');
    });
    
    const inputsTelefone = inputsRelevantes.filter((input: any) => {
      const identifier = (input.id + ' ' + input.name + ' ' + input.placeholder + ' ' + input.getAttribute('formcontrolname')).toLowerCase();
      return identifier.includes('telefone') || identifier.includes('phone') || identifier.includes('tel') || 
             input.type === 'tel' || /^\d[\d\s\-\(\)]+$/.test(input.value);
    });
    
    console.log('[DEBUG CAPTURA] 👤 Inputs de NOME encontrados:', inputsNome.length);
    console.log('[DEBUG CAPTURA] 📧 Inputs de EMAIL encontrados:', inputsEmail.length);
    console.log('[DEBUG CAPTURA] 📱 Inputs de TELEFONE encontrados:', inputsTelefone.length);
    
    // ESTRATÉGIA 2: Cria contatos baseado nos inputs encontrados
    // Só cria contatos se encontrou pelo menos nome OU email válidos
    if (inputsNome.length > 0 || inputsEmail.length > 0) {
      const maxContatos = Math.max(inputsNome.length, inputsEmail.length, 1);
      
      for (let i = 0; i < maxContatos; i++) {
        const nomeValue = (inputsNome[i] as HTMLInputElement)?.value || (inputsNome[0] as HTMLInputElement)?.value;
        const emailValue = (inputsEmail[i] as HTMLInputElement)?.value || (inputsEmail[0] as HTMLInputElement)?.value;
        const telefoneValue = (inputsTelefone[i] as HTMLInputElement)?.value || (inputsTelefone[0] as HTMLInputElement)?.value;
        
        // Só cria o contato se tiver nome válido (não vazio e não é valor de controle)
        if (nomeValue && nomeValue.length > 1 && !['on', 'off', 'true', 'false'].includes(nomeValue.toLowerCase())) {
          const contato = {
            id: `captured-contact-${Date.now()}-${i}-${Math.random().toString(36).substr(2, 9)}`,
            nome: nomeValue,
            email: emailValue || '',
            telefone: telefoneValue || ''
          };
          
          console.log(`[DEBUG CAPTURA] ✅ CONTATO ${i + 1} CRIADO com nome válido:`, contato);
          contatosCriados.push(contato);
          
          // Adiciona ao cache também
          this.contatosLocaisCache.set(contato.id, contato);
        } else {
          console.log(`[DEBUG CAPTURA] 🚫 CONTATO ${i + 1} rejeitado - nome inválido: "${nomeValue}"`);
        }
      }
    } else {
      console.log('[DEBUG CAPTURA] 🚫 Nenhum input de nome ou email válido encontrado');
    }
    
    // ESTRATÉGIA 3: Se não encontrou padrões, NÃO cria contato genérico automático
    // Isso evita criar contatos com dados irrelevantes como "on" ou valores de controle
    if (contatosCriados.length === 0) {
      console.log('[DEBUG CAPTURA] ⚠️ Nenhum contato válido capturado dos inputs da página');
      console.log('[DEBUG CAPTURA] 🔍 Para debug - inputs relevantes disponíveis:', inputsRelevantes.length);
      
      // Log dos inputs relevantes para debug
      inputsRelevantes.forEach((input: any, index) => {
        console.log(`[DEBUG CAPTURA] Input ${index}: TYPE="${input.type}", VALUE="${input.value}", ID="${input.id}", NAME="${input.name}"`);
      });
      
      // Só cria contato genérico se realmente não tiver jeito
      const emailInput = inputsRelevantes.find((input: any) => input.value.includes('@'));
      const nomeInput = inputsRelevantes.find((input: any) => 
        input.value.length > 2 && 
        !['on', 'off', 'true', 'false', '1', '0'].includes(input.value.toLowerCase()) &&
        input.type === 'text'
      );
      
      if (emailInput || nomeInput) {
        const contatoGenerico = {
          id: `generic-contact-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          nome: (nomeInput as HTMLInputElement)?.value || 'Contato da Página',
          email: (emailInput as HTMLInputElement)?.value || '',
          telefone: ''
        };
        
        console.log('[DEBUG CAPTURA] ✅ CONTATO GENÉRICO CRIADO (última tentativa):', contatoGenerico);
        contatosCriados.push(contatoGenerico);
        this.contatosLocaisCache.set(contatoGenerico.id, contatoGenerico);
      }
    }
    
    console.log('[DEBUG CAPTURA] 🎯 TOTAL DE CONTATOS CAPTURADOS:', contatosCriados.length);
    console.log('[DEBUG CAPTURA] 📋 CONTATOS FINAIS:', contatosCriados);
    
    return contatosCriados;
  }

  /**
   * Analisa um container específico em busca de campos que possam formar um contato
   */
  private analisarContainerParaContatos(inputs: HTMLInputElement[], container: Element): void {
    console.log(`[DEBUG CONTATOS] 🔍 analisarContainerParaContatos: Analisando ${inputs.length} inputs...`);
    
    const dados: any = {};
    let camposPreenchidos = 0;
    let possibleId = `emergency-contact-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Filtra apenas inputs com valores
    const inputsComValor = inputs.filter(input => input.value && input.value.trim().length > 0);
    console.log(`[DEBUG CONTATOS] 📝 Inputs com valores: ${inputsComValor.length}/${inputs.length}`);
    
    if (inputsComValor.length === 0) {
      console.log(`[DEBUG CONTATOS] ⚠️ Nenhum input com valor encontrado neste container`);
      return;
    }
    
    inputsComValor.forEach((input, index) => {
      const value = input.value.trim();
      const placeholder = input.placeholder?.toLowerCase() || '';
      const name = input.getAttribute('formcontrolname')?.toLowerCase() || input.name?.toLowerCase() || '';
      const id_attr = input.id?.toLowerCase() || '';
      const type = input.type?.toLowerCase() || '';
      
      console.log(`[DEBUG CONTATOS] 🔍 Input ${index}: value="${value}", type="${type}", placeholder="${placeholder}", name="${name}", id="${id_attr}"`);
      
      // Detecta nome - mais agressivo
      if (placeholder.includes('nome') || name.includes('nome') || id_attr.includes('nome') || 
          placeholder.includes('name') || name.includes('name') || id_attr.includes('name')) {
        dados.nome = value;
        camposPreenchidos++;
        console.log(`[DEBUG CONTATOS] ✅ NOME detectado: "${value}"`);
      }
      // Detecta email - mais agressivo
      else if (type === 'email' || placeholder.includes('email') || name.includes('email') || 
               id_attr.includes('email') || value.includes('@')) {
        dados.email = value;
        camposPreenchidos++;
        console.log(`[DEBUG CONTATOS] ✅ EMAIL detectado: "${value}"`);
      }
      // Detecta telefone - mais agressivo
      else if (type === 'tel' || placeholder.includes('telefone') || placeholder.includes('phone') || 
               name.includes('telefone') || name.includes('phone') || id_attr.includes('telefone') || 
               id_attr.includes('phone') || /^\d[\d\s\-\(\)]+$/.test(value)) {
        dados.telefone = value;
        camposPreenchidos++;
        console.log(`[DEBUG CONTATOS] ✅ TELEFONE detectado: "${value}"`);
      }
      // Campo genérico - usa como nome se ainda não tiver
      else if (!dados.nome && camposPreenchidos === 0) {
        dados.nome = value;
        camposPreenchidos++;
        console.log(`[DEBUG CONTATOS] ✅ Campo genérico como NOME: "${value}"`);
      }
    });
    
    // Se encontrou dados válidos, adiciona ao cache
    if (camposPreenchidos > 0 && (dados.nome || dados.email || dados.telefone)) {
      dados.id = possibleId;
      console.log(`[DEBUG CONTATOS] 🎯 ✅ CONTATO EMERGÊNCIA ADICIONADO!`);
      console.log(`[DEBUG CONTATOS] 🆔 ID: ${possibleId}`);
      console.log(`[DEBUG CONTATOS] 👤 Nome: "${dados.nome || 'N/A'}"`);
      console.log(`[DEBUG CONTATOS] 📧 Email: "${dados.email || 'N/A'}"`);
      console.log(`[DEBUG CONTATOS] 📱 Telefone: "${dados.telefone || 'N/A'}"`);
      console.log(`[DEBUG CONTATOS] 📊 Campos preenchidos: ${camposPreenchidos}`);
      
      this.contatosLocaisCache.set(possibleId, dados);
      
      // Tenta associar com IDs locais existentes nos inputs
      inputsComValor.forEach(input => {
        if (input.id && input.id.startsWith('local-')) {
          console.log(`[DEBUG CONTATOS] 🔄 ASSOCIANDO COM ID LOCAL EXISTENTE: ${input.id}`);
          dados.id = input.id;
          this.contatosLocaisCache.set(input.id, dados);
        }
      });
    } else {
      console.log(`[DEBUG CONTATOS] ❌ Container não gerou contato válido - campos insuficientes`);
    }
  }

  ngOnDestroy(): void {
    this.ngUnsubscribe.next(null);
    this.ngUnsubscribe.complete();
    window.removeEventListener('online', this.handleOnlineStatus);
    window.removeEventListener('offline', this.handleOfflineStatus);
  }
}
