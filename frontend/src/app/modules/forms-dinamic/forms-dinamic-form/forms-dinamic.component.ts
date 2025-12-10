import { AfterViewInit, Component, Injector, OnDestroy, OnInit, ViewChild, ViewContainerRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormularioService } from '../../formulario/shared/formulario.service';
import { GeneratedFormFactoryService } from 'app/shared/services/generated-form-factory.service';
import { FormGeneratorService } from 'app/shared/services/form-generator.service';
import { debounceTime, takeUntil, firstValueFrom } from 'rxjs';
import { BaseResourceFormComponent } from 'app/shared/components/form/form.component';
import { Resposta } from '../shared/forms-dinamic.model';
import { RegistroDoFormulario } from 'app/modules/registro-do-formulario/shared/registro-do-formulario.model';
import { RegistroDoFormularioService } from 'app/modules/registro-do-formulario/shared/registro-do-formulario.service';
import { LocalStorageService } from 'app/shared/services/local-storage.service';
import { FormGroup } from '@angular/forms';
import { ChangeDetectorRef } from '@angular/core';
import { environment } from 'environments/environment';
import { SessaoService } from 'app/modules/sessao/shared/sessao.service';
import { NavigationHistoryService } from 'app/shared/services/navegation-history.service';

@Component({
  selector: 'app-forms-dinamic',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './forms-dinamic.component.html',
  styleUrl: './forms-dinamic.component.scss'
})
export class FormsDinamicComponent extends BaseResourceFormComponent<Resposta> implements AfterViewInit, OnDestroy, OnInit {

  jsonData: any;
  formularioInfo: any = {
    nome: '',
    descricao: '',
    icone: null,
    tituloSessao: ''
  }; // Informações do formulário (nome, descrição, ícone, título da sessão)
  iconeBlobUrl: string | null = null; // URL do ícone convertido para blob
  @ViewChild('placeToRender', { read: ViewContainerRef }) target!: ViewContainerRef;
  formID: number;
  registroDoFormulario: RegistroDoFormulario = new RegistroDoFormulario();
  perguntasRespostas: any[];
  formDinamic: FormGroup;
  itensDoFormulario: any[];
  resourceFormArray: any[];
  sessoesDoFormulario: any[];

  constructor(protected injector: Injector,
    protected formularioService: FormularioService,
    private formGeneratorService: FormGeneratorService,
    private generatedFormFactoryService: GeneratedFormFactoryService,
    protected registroDoFormularioService: RegistroDoFormularioService,
    private cdr: ChangeDetectorRef,
    protected http: HttpClient,
    private sessaoDoFormularioService: SessaoService,
          navigationHistoryService: NavigationHistoryService
    

  ) {
    super(injector, new Resposta(), registroDoFormularioService, Resposta.fromJson, navigationHistoryService);
    this.buildResourceForm();
  }

  ngAfterViewInit(): void {
    this.formID = this.route.snapshot.params['id'];
    const sessionParam = this.route.snapshot.params['session'];
    
    // Inicializa com valores temporários
    this.formularioInfo = {
      nome: 'Carregando...',
      descricao: 'Buscando informações do formulário...',
      icone: null,
      tituloSessao: ''
    };
    
    // Usar setTimeout para evitar ExpressionChangedAfterItHasBeenCheckedError
    setTimeout(() => {
      this.carregarInformacoesFormulario(); // Carrega dados do formulário
    }, 0);
    
    this.exportToJson();
    setTimeout(() => {
      if (sessionParam && Array.isArray(this.itensDoFormulario)) {
        this.itensDoFormulario = this.itensDoFormulario.filter(
          item => item.session === sessionParam
        );
      }
      this.cdr.detectChanges();
    }, 500)

  }

  changeSession(jsondata: any) {
    const sessions = jsondata.config.sessions;
    const sessionParam = this.route.snapshot.params['session'];
    if (sessionParam) {
      // Já existe uma sessão na URL, não faz nada
      return;
    }
    if (Array.isArray(sessions) && sessions.length > 0) {
      // Supondo que cada sessão tem uma propriedade 'numero'
      const minSession = sessions.reduce((min: any, curr: any) => {
        return Number(curr.numero) < Number(min.numero) ? curr : min;
      }, sessions[0]);
      if (minSession) {
        this.router.navigate([`formsdinamic/${this.formID}/resp/${minSession}`]);
      } else {
        console.error('Nenhuma sessão válida encontrada:', sessions);
      }
    } else {
      console.error('Sessions array está vazio ou inválido:', sessions);
    }
  }

  exportToJson() {
    // OFFLINE
    if (!navigator.onLine) {
      const formulariosJsonOffline = JSON.parse(localStorage.getItem('formulariosJsonOffline') || '[]');
      const formularioJson = formulariosJsonOffline.find((f: any) => Number(f.id) === Number(this.formID))?.json;

      if (formularioJson) {
        console.log('Carregando JSON do localStorage:', formularioJson);
        this.jsonData = formularioJson.data;
        this.cdr.detectChanges();
        const nameJson = this.jsonData.config.name;
        this.buildJson(nameJson);
        console.log('JSON carregado do localStorage:', this.jsonData);
      } else {
        console.error('Formulário não disponível offline.');
      }
      return;
    }


    // ONLINE
    this.formularioService.exportToJson(this.formID).subscribe({
      next: (json) => {
        this.jsonData = json.data;
        this.changeSession(this.jsonData);

        if (this.jsonData && this.jsonData.config && this.jsonData.config.name) {
          const nameJson = this.jsonData.config.name;
          console.log('Entrou no exportToJson ONLINE:', this.jsonData);
          this.formularioService.saveJson(this.jsonData).subscribe({
            next: (json) => {
              setTimeout(() => {
                this.buildJson(json.config.name);
              }, 3000);
            },
            error: (err) => {
              console.error('Erro ao salvar o JSON no backend:', err);
            }
          });
        }
      },
      error: (err) => {
        console.error('Erro ao chamar exportToJson:', err);
      }
    });
  }

  buildJson(jsonName: any) {
    const dictionary = this.jsonData;

    if (dictionary) {
      this.generatedFormFactoryService.getDataToCreateFrom(
        dictionary,
        this.target,
        () => { this.loadResource(); },
        this.resourceForm,
        () => { this.submitFormDinamic(); },
        () => { this.deleteResource(); },
        "new"
      );
      
      setTimeout(() => {
        this.carregarTituloSessao();
      }, 100);
      
      setTimeout(() => {
        if (!this.formularioInfo.tituloSessao || this.formularioInfo.tituloSessao.startsWith('Sessão ')) {
          this.carregarTituloSessao();
        }
      }, 1000);
    } else {
      console.error('JSON do formulário não está disponível.');
    }
  }

  async carregarTituloSessao() {
    const sessionParam = this.route.snapshot.params['session'];
    // Tentativa 1: Buscar nos itensDoFormulario
    if (sessionParam && this.itensDoFormulario && this.itensDoFormulario.length > 0) {
      const primeiroItem = this.itensDoFormulario[0];
      
      if (primeiroItem && primeiroItem.tituloSessao) {
        this.formularioInfo.tituloSessao = primeiroItem.tituloSessao;
        this.cdr.detectChanges();
        return;
      }
    }
    
    // Tentativa 2: Buscar no jsonData.config.sessions
    if (sessionParam && this.jsonData && this.jsonData.config && this.jsonData.config.sessions) {
      const sessions = this.jsonData.config.sessions;
      
      // Verificar se sessions contém apenas números ou objetos
      if (sessions.length > 0) {
        const firstSession = sessions[0];
        
        // Se for um array de números simples
        if (typeof firstSession === 'number' || typeof firstSession === 'string') {
          const sessionExists = sessions.includes(Number(sessionParam)) || sessions.includes(sessionParam);
          
          if (sessionExists) {
            // Continua para próximas tentativas, mas pelo menos sabemos que a sessão existe
          }
        } else {
          // Se for um array de objetos
          const sessaoAtual = sessions.find((s: any) => 
            s.numero === sessionParam || 
            String(s.numero) === String(sessionParam) ||
            s.id === sessionParam ||
            String(s.id) === String(sessionParam)
          );
          
          
          if (sessaoAtual) {
            const titulo = sessaoAtual.titulo || sessaoAtual.nome || sessaoAtual.tituloSessao || `Sessão ${sessionParam}`;
            this.formularioInfo.tituloSessao = titulo;
            this.cdr.detectChanges();
            return;
          }
        }
      }
    }
    
    // Tentativa 2.5: Buscar títulos de sessão em outras partes do jsonData
    if (sessionParam && this.jsonData) {
      // PRIORIDADE: Buscar especificamente sessionTitle
      if (this.jsonData.config && this.jsonData.config.sessionTitle) {
        const titulo = this.jsonData.config.sessionTitle[sessionParam] || this.jsonData.config.sessionTitle[Number(sessionParam)];
        if (titulo) {
          this.formularioInfo.tituloSessao = titulo;
          this.cdr.detectChanges();
          return;
        }
      }
      
      // Buscar em sessionTitles (plural)
      if (this.jsonData.config && this.jsonData.config.sessionTitles) {
        const titulo = this.jsonData.config.sessionTitles[sessionParam] || this.jsonData.config.sessionTitles[Number(sessionParam)];
        if (titulo) {
          this.formularioInfo.tituloSessao = titulo;
          this.cdr.detectChanges();
          return;
        }
      }
      
      // Buscar em stepperSessionTitles
      if (this.jsonData.config && this.jsonData.config.stepperSessionTitles) {
        const titulo = this.jsonData.config.stepperSessionTitles[sessionParam] || this.jsonData.config.stepperSessionTitles[Number(sessionParam)];
        if (titulo) {
          this.formularioInfo.tituloSessao = titulo;
          this.cdr.detectChanges();
          return;
        }
      }
      
      // Buscar em outras propriedades menos prioritárias
      const possibleTitleProps = ['titles', 'sessaoTitulos', 'sessionNames', 'titulosSessao'];
      for (const prop of possibleTitleProps) {
        if (this.jsonData.config && this.jsonData.config[prop]) {
          const titulo = this.jsonData.config[prop][sessionParam] || this.jsonData.config[prop][Number(sessionParam)];
          if (titulo) {
            this.formularioInfo.tituloSessao = titulo;
            this.cdr.detectChanges();
            return;
          }
        }
      }
      
      // Buscar recursivamente em todo o jsonData
      const foundTitle = this.buscarTituloRecursivo(this.jsonData, sessionParam);
      if (foundTitle) {
        this.formularioInfo.tituloSessao = foundTitle;
        this.cdr.detectChanges();
        return;
      }
    }
    
    // Tentativa 3: Buscar em sessoesDoFormulario
    if (sessionParam && this.sessoesDoFormulario && this.sessoesDoFormulario.length > 0) {
      const sessaoAtual = this.sessoesDoFormulario.find((s: any) => 
        s.numero === sessionParam || 
        String(s.numero) === String(sessionParam) ||
        s.id === sessionParam ||
        String(s.id) === String(sessionParam) ||
        s.codigoSessao === sessionParam ||
        String(s.codigoSessao) === String(sessionParam)
      );
      
      if (sessaoAtual) {
        const titulo = sessaoAtual.tituloSessao || sessaoAtual.titulo || sessaoAtual.nome || `Sessão ${sessionParam}`;
        this.formularioInfo.tituloSessao = titulo;
        this.cdr.detectChanges();
        return;
      }
    }
    
    // Tentativa 4: Buscar usando o serviço SessaoDoFormularioService
    if (sessionParam && this.formID) {
      try {
        const sessoesFromService = await firstValueFrom(this.sessaoDoFormularioService.getAll());
        
        // Buscar por formulário ID e sessão
        const sessaoAtual = sessoesFromService.find((s: any) => 
          (s.formulario === this.formID || s.formularioId === this.formID) &&
          (s.codigoSessao === sessionParam || 
           String(s.codigoSessao) === String(sessionParam) ||
           s.numero === sessionParam || 
           String(s.numero) === String(sessionParam))
        );
        
        if (sessaoAtual && sessaoAtual.tituloSessao) {
          this.formularioInfo.tituloSessao = sessaoAtual.tituloSessao;
          this.cdr.detectChanges();
          return;
        }
      } catch (error) {
        console.log('Erro ao buscar via serviço:', error);
      }
    }
    
    // Tentativa 5: Buscar em localStorage (dados offline)
    try {
      const formulariosJsonOffline = localStorage.getItem('formulariosJsonOffline');
      if (formulariosJsonOffline && sessionParam) {
        const formularios = JSON.parse(formulariosJsonOffline);
        const formularioAtual = formularios.find((f: any) => Number(f.id) === Number(this.formID));
        
        if (formularioAtual && formularioAtual.json && formularioAtual.json.config && formularioAtual.json.config.sessions) {
          const sessions = formularioAtual.json.config.sessions;
          const sessaoAtual = sessions.find((s: any) => 
            s.numero === sessionParam || 
            String(s.numero) === String(sessionParam) ||
            s.id === sessionParam ||
            String(s.id) === String(sessionParam)
          );
          
          if (sessaoAtual) {
            const titulo = sessaoAtual.titulo || sessaoAtual.nome || sessaoAtual.tituloSessao || `Sessão ${sessionParam}`;
            this.formularioInfo.tituloSessao = titulo;
            this.cdr.detectChanges();
            return;
          }
        }
      }
    } catch (error) {
      console.log('Erro ao buscar em localStorage:', error);
    }
    
    // Fallback melhorado
    if (sessionParam) {
      // Se o parâmetro da sessão parecer ser um título, usa ele diretamente
      if (isNaN(Number(sessionParam)) && sessionParam.length > 2) {
        this.formularioInfo.tituloSessao = sessionParam;
      } else {
        this.formularioInfo.tituloSessao = `Sessão ${sessionParam}`;
      }
      this.cdr.detectChanges();
    }
    
  }

  getDataFromAPI() {
    super.ngOnInit();
  }

  protected buildResourceForm(): void {
    this.resourceForm = this.formBuilder.group({
      id: [null],
    });

    this.resourceForm.valueChanges
      .pipe(debounceTime(300))
      .subscribe((formData) => {
        const perguntasRespostas = Object.keys(formData)
          .filter(key => key !== 'id' && key !== 'updatedAt')
          .map(key => ({
            pergunta: key,
            resposta: formData[key]
          }));

        localStorage.setItem('perguntasRespostas', JSON.stringify(perguntasRespostas));
      });
  }

  async carregarInformacoesFormulario() {
    try {
      if (!this.formID) {
        console.error('FormID não está definido!');
        return;
      }
      
      if (navigator.onLine) {
        this.formularioService.getAll().subscribe({
          next: (formularios) => {
            const formulario = formularios.find(f => f.id === this.formID || f.id == this.formID || String(f.id) === String(this.formID));
            if (formulario) {
              this.formularioInfo = {
                nome: formulario.nome,
                descricao: formulario.descricao,
                icone: formulario.icone,
                tituloSessao: ''
              };
              
              if (formulario.icone) {
                this.carregarIcone(formulario.icone);
              }
            } else {
              // Tentativa adicional com conversão
              const formularioConvertido = formularios.find(f => Number(f.id) === Number(this.formID));
              if (formularioConvertido) {
                this.formularioInfo = {
                  nome: formularioConvertido.nome,
                  descricao: formularioConvertido.descricao,
                  icone: formularioConvertido.icone,
                  tituloSessao: ''
                };
                
                if (formularioConvertido.icone) {
                  this.carregarIcone(formularioConvertido.icone);
                }
              }
            }
          },
          error: (err) => {
            console.error('Erro ao carregar lista de formulários:', err);
            this.carregarFormularioOffline();
          }
        });
      } else {
        this.carregarFormularioOffline();
      }
    } catch (error) {
      console.error('Erro geral ao carregar informações do formulário:', error);
    }
  }

  private carregarFormularioOffline() {
    const formulariosOffline = JSON.parse(localStorage.getItem('formulariosOffline') || '[]');
    const formulario = formulariosOffline.find((f: any) => Number(f.id) === Number(this.formID));
    
    if (formulario) {
      this.formularioInfo = {
        nome: formulario.nome,
        descricao: formulario.descricao,
        icone: formulario.icone,
        tituloSessao: ''
      };
      
      if (formulario.icone) {
        this.carregarIcone(formulario.icone);
      }
    } else {
      console.error('Formulário não encontrado no localStorage');
    }
  }

  async carregarIcone(icone: any) {
    try {
      if (typeof icone === 'string' && /^\d+$/.test(icone)) {
        const blobUrl = await this.loadIconeAsBlobUrl(icone);
        if (blobUrl) {
          this.iconeBlobUrl = blobUrl;
          this.cdr.detectChanges();
        }
      } else if (typeof icone === 'string' && (icone.startsWith('http') || icone.startsWith('data:'))) {
        this.iconeBlobUrl = icone;
        this.cdr.detectChanges();
      } else if (icone && typeof icone === 'object') {
        if (icone.url) {
          this.iconeBlobUrl = icone.url;
        } else if (icone.path) {
          this.iconeBlobUrl = icone.path;
        } else if (icone.files && icone.files.length > 0) {
          const file = icone.files[0];
          if (file.dataBlob) {
            this.iconeBlobUrl = `data:${file.contentType || 'image/jpeg'};base64,${file.dataBlob}`;
          } else if (file.url) {
            this.iconeBlobUrl = file.url;
          } else if (file.path) {
            this.iconeBlobUrl = file.path;
          }
        } else if (icone.dataBlob || icone.base64) {
          const blobUrl = this.createBlobFromFileData(icone);
          if (blobUrl) {
            this.iconeBlobUrl = blobUrl;
          }
        }
        this.cdr.detectChanges();
      }
    } catch (error) {
      console.error('Erro ao carregar ícone:', error);
    }
  }

  async loadIconeAsBlobUrl(iconeId: string): Promise<string | null> {
    if (!iconeId || !/^\d+$/.test(iconeId)) {
      return null;
    }

    try {      
      try {
        const fieldFileResponse: any = await firstValueFrom(
          this.http.get(`${environment.backendUrl}/api/field-file/files/${iconeId}`)
        );
        if (fieldFileResponse.files && fieldFileResponse.files.length > 0) {
          const file = fieldFileResponse.files[0];
          const blobUrl = this.createBlobFromFileData(file);
          if (blobUrl) {
            return blobUrl;
          }
        }
      } catch (filesError) {
        console.error('Erro na rota /files:', filesError);
      }

      try {
        const basicFieldFileResponse: any = await firstValueFrom(
          this.http.get(`${environment.backendUrl}/api/field-file/${iconeId}`)
        );
        
        if (basicFieldFileResponse.dataBlob || basicFieldFileResponse.base64) {
          const blobUrl = this.createBlobFromFileData(basicFieldFileResponse);
          if (blobUrl) {
            return blobUrl;
          }
        }
      } catch (basicError) {
        console.error('Erro ao buscar FieldFile básico:', basicError);
      }

      return null;
    } catch (error) {
      console.error('Erro geral ao carregar dados do ícone:', error);
      return null;
    }
  }

  private createBlobFromFileData(file: any): string | null {
    const imageData = file.base64 || file.dataBlob;
    
    if (!imageData) {
      return null;
    }

    try {
      let blob: Blob;
      
      if (file.base64 && typeof file.base64 === 'string') {     
        let base64Data = file.base64;
        if (base64Data.includes(',')) {
          base64Data = base64Data.split(',')[1];
        }
        
        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        blob = new Blob([byteArray], { type: `image/${file.extension || 'png'}` });
      }
      else if (file.dataBlob && typeof file.dataBlob === 'string') {
        let base64Data = file.dataBlob;
        if (base64Data.includes(',')) {
          base64Data = base64Data.split(',')[1];
        }
        
        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        blob = new Blob([byteArray], { type: `image/${file.extension || 'png'}` });
      }
      else if (Array.isArray(file.dataBlob)) {
        const byteArray = new Uint8Array(file.dataBlob);
        blob = new Blob([byteArray], { type: `image/${file.extension || 'png'}` });
      }
      else {
        return null;
      }
      
      return URL.createObjectURL(blob);
    } catch (error) {
      console.error('Erro ao criar blob do arquivo:', error);
      return null;
    }
  }

  /**
   * Busca recursivamente por títulos de sessão em qualquer parte do objeto
   * Prioriza propriedades específicas de sessão para evitar pegar nomes de perguntas
   */
  private buscarTituloRecursivo(obj: any, sessionParam: string, depth: number = 0): string | null {
    if (depth > 5 || !obj || typeof obj !== 'object') {
      return null;
    }

    // Se é um array, verificar cada elemento
    if (Array.isArray(obj)) {
      for (const item of obj) {
        const result = this.buscarTituloRecursivo(item, sessionParam, depth + 1);
        if (result) return result;
      }
      return null;
    }

    // Verificar propriedades específicas de sessão (PRIORIDADE ALTA)
    const sessionTitleKeys = ['sessionTitle', 'tituloSessao', 'sessionName'];
    const sessionKeys = ['sessao', 'session', 'numero', 'number', 'id', 'codigoSessao'];

    // Se o objeto tem uma chave de sessão que corresponde ao parâmetro
    for (const sessionKey of sessionKeys) {
      if (obj[sessionKey] === sessionParam || String(obj[sessionKey]) === String(sessionParam)) {
        // Procurar PRIMEIRO por chaves específicas de título de sessão
        for (const titleKey of sessionTitleKeys) {
          if (obj[titleKey] && typeof obj[titleKey] === 'string') {
            return obj[titleKey];
          }
        }
        
        // Se não encontrar títulos específicos de sessão, buscar títulos genéricos
        // mas apenas se não estivermos em um contexto de pergunta/questão
        const genericTitleKeys = ['titulo', 'title', 'nome', 'name', 'label'];
        const isQuestionContext = obj.hasOwnProperty('question') || obj.hasOwnProperty('pergunta') || 
                                obj.hasOwnProperty('type') || obj.hasOwnProperty('campo') ||
                                obj.hasOwnProperty('input') || obj.hasOwnProperty('component');
        
        if (!isQuestionContext) {
          for (const titleKey of genericTitleKeys) {
            if (obj[titleKey] && typeof obj[titleKey] === 'string') {
              return obj[titleKey];
            }
          }
        }
      }
    }

    // Buscar recursivamente em propriedades do objeto
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        const result = this.buscarTituloRecursivo(obj[key], sessionParam, depth + 1);
        if (result) return result;
      }
    }

    return null;
  }

}