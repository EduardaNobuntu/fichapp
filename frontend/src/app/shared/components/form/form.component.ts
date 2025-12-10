import { HttpClient } from '@angular/common/http';
import { OnInit, AfterContentChecked, Injector, Directive, OnDestroy, Input, Optional } from '@angular/core';
import { FormBuilder, FormGroup } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { TranslocoService } from '@ngneat/transloco';
import { RegistroDoFormularioService } from 'app/modules/registro-do-formulario/shared/registro-do-formulario.service';
import { BaseResourceModel } from 'app/shared/models/base-resource.model';
import { LocalStorageFormService } from 'app/shared/services/local-storage-form.service';
import { NavigationHistoryService } from 'app/shared/services/navegation-history.service';
import { BaseResourceService } from 'app/shared/services/shared.service';
import { environment } from 'environments/environment';
import { Subject } from 'rxjs';
import { switchMap, takeUntil } from "rxjs/operators";
import { MatSnackBar } from '@angular/material/snack-bar';
import { IPageStructure } from 'app/shared/models/pageStructure';
import { FormularioService } from 'app/modules/formulario/shared/formulario.service';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';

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
  protected formularioService: FormularioService
  private translocoService: TranslocoService;
  protected registroDoFormularioService: RegistroDoFormularioService;
  // protected navigationHistoryService: NavigationHistoryService
  inputValue: any;
  fileName: string;
  matSnackBar: MatSnackBar;
protected matDialog: MatDialog;
protected dialogRef: MatDialogRef<any>;

  constructor(
    protected injector: Injector,
    public resource: T,
    protected resourceService: BaseResourceService<T>,
    protected jsonDataToResourceFn: (jsonData) => T,
    private navigationHistoryService: NavigationHistoryService,

  ) {
    this.route = this.injector.get(ActivatedRoute);
    this.router = this.injector.get(Router);
    this.formBuilder = this.injector.get(FormBuilder);
    this.http = this.injector.get(HttpClient);

    this.localStorageFormService = this.injector.get(LocalStorageFormService);
    this.translocoService = this.injector.get(TranslocoService);
    // 2. INJETE MANUALMENTE AQUI DENTRO
  this.matDialog = this.injector.get(MatDialog);
  
  // Tenta pegar o DialogRef (opcional, caso não esteja num dialog retorna null)
  this.dialogRef = this.injector.get(MatDialogRef, null);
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
    // 1. IDENTIFICAR A PILHA (Todos os modais abertos no momento)
    // Isso vai te mostrar se existe 1 ou 2 modais abertos e quais são os IDs deles
    console.log("=== DEBUG DIALOGS ABERTOS ===");
    this.matDialog.openDialogs.forEach((ref, index) => {
        console.log(`Dialog #${index}: ID = ${ref.id}`, ref.componentInstance);
    });

    // 2. IDENTIFICAR O ATUAL (Se este componente souber quem ele é)
    // Para isso funcionar, você precisa ter injetado: 
    // @Optional() public dialogRef: MatDialogRef<NomeDoSeuComponente> no construtor
    if (this.dialogRef) {
         console.log(">> EU SOU O DIALOG DE ID:", this.dialogRef.id);
    } else {
         console.log(">> EU NÃO ESTOU EM UM DIALOG (ou sem referência)");
    }
    console.log("=============================");
    console.log("classname", (this.resource.constructor as any).name.slice(1));
    console.log(this.resourceForm.value)
    if (this.resourceForm.invalid) {
      this.resourceForm.markAllAsTouched();
      console.log("Formulário inválido:", this.resourceForm);
      alert("Formulário inválido. Por favor, corrija os campos que estão destacados");
      return;
    }
    this.submittingForm = true;
    console.log("currentAction: ", this.currentAction);
    if (this.currentAction == "new") {
      //TODO: achar uma forma de encontrar o filho
      this.submitFormWithChild();
      // this.createResource();
    }
    else // currentAction == "edit"
      // this.updateResource();
      this.updateFormWithChild();
  }

  // Método para tratar quando ficar online
  handleOnlineStatus = () => {
    this.enviarRegistrosPendentes();
  };

  // Método para tratar quando ficar offline (opcional)
  handleOfflineStatus = () => {
    console.warn('Você está offline. Registros serão salvos localmente.');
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
          console.log('Registro reenviado com sucesso:', registroObj);
        },
        error: (err) => {
          console.error('Erro ao reenviar registro:', err);
        }
      });
    });
  }


  async submitFormDinamic() {
    if (this.resourceForm.invalid) {
      this.resourceForm.markAllAsTouched();
      alert("Formulário inválido. Por favor, corrija os campos que estão destacados.");
      return;
    }

    this.submittingForm = true;
    const formValue = this.resourceForm.value;
    const idResposta = formValue.id;
    const formularioId = this.route.snapshot.params['id'];

    try {
      // 🔹 1. Busca os itens do formulário (online ou offline)
      let itensFormulario: any[] = [];

      if (navigator.onLine) {
        const formulario = await this.formularioService.getById(formularioId).toPromise();
        itensFormulario = formulario?.item || [];
      } else {
        const formulariosOffline = JSON.parse(localStorage.getItem('formulariosJsonOffline') || '[]');
        const formularioOffline = formulariosOffline.find((f: any) => Number(f.id) === Number(formularioId));
        itensFormulario = formularioOffline?.json?.data?.itens || [];
      }

      // 🔹 2. Pega o último ID de item existente
      const ultimoItemId = itensFormulario.length > 0 ? itensFormulario[itensFormulario.length - 1].id : null;

      // 🔹 3. Processa os registros
      Object.keys(formValue).forEach((key) => {
        if (key !== 'id' && key !== 'updatedAt') {
          let registro = formValue[key];

          if (!Array.isArray(registro)) {
            registro = [registro];
          }

          registro = registro.map((item: any) => (item && typeof item === 'object' && 'id' in item) ? item.id : item);
          const valorFinal = registro.length === 1 ? registro[0] : registro;

          const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
          const usuarioId = currentUser?.id || null;
          const idcontato = this.route.snapshot.params['idcontato'] || null;

          // 🔹 4. Usa o último ID de item no lugar da key
          const itemDoFormularioId = ultimoItemId ?? key;

          const registroObj = {
            idResposta: idResposta,
            usuario: idcontato || usuarioId,
            itemDoFormulario: itemDoFormularioId+1,
            detalhesDoRegistro: Array.isArray(valorFinal) ? JSON.stringify(valorFinal) : valorFinal,
            formulario: formularioId,
            dataDeRegistro: new Date().toISOString().split('T')[0],
            registroByLink: idcontato ? 'true' : 'false',
          };

          // 🔹 5. Armazena no localStorage
          let pendentes = JSON.parse(localStorage.getItem('registrosPendentes') || '[]');
          const idxExistente = pendentes.findIndex(
            (item) =>
              item.itemDoFormulario === registroObj.itemDoFormulario &&
              item.idResposta === registroObj.idResposta
          );

          if (idxExistente !== -1) {
            pendentes[idxExistente] = registroObj;
          } else {
            pendentes.push(registroObj);
          }

          localStorage.setItem('registrosPendentes', JSON.stringify(pendentes));

          // 🔹 6. Envia online se possível
          if (navigator.onLine) {
            this.processPendingUploads();
            this.registroDoFormularioService.create(registroObj).subscribe({
              next: () => {
                console.log('Registro salvo:', registroObj);

                let pendentesAtualizados = JSON.parse(localStorage.getItem('registrosPendentes') || '[]');
                pendentesAtualizados = pendentesAtualizados.filter(
                  (item) => JSON.stringify(item) !== JSON.stringify(registroObj)
                );
                localStorage.setItem('registrosPendentes', JSON.stringify(pendentesAtualizados));

                alert('Formulário enviado com sucesso!');
                this.router.navigate(['/home']);
              },
              error: (err) => {
                console.error('Erro ao salvar registro:', err);
                alert('Sem conexão. Registro salvo localmente!');
              },
            });
          } else {
            alert('Sem conexão. Registro salvo localmente!');
          }
        }
      });
    } catch (err) {
      console.error('Erro ao buscar formulário:', err);
      alert('Erro ao carregar estrutura do formulário.');
    }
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
        console.error('Erro ao fazer upload do arquivo:', error);
      }
    }
  }

  /** 
   * Envia os dados do formulário para a API e salva os dados dos filhos no banco de dados
   * @param childrenData Dados dos filhos que serão salvos no banco de dados
   */
  submitFormWithChild() {
    let childrenData = [];
    this.submittingForm = true;
    for (let field in this.resourceForm.value) {
      if (this.resourceForm.value[field] instanceof Array) {
        for (let i = 0; i < this.resourceForm.value[field].length; i++) {
          if (this.resourceForm.value[field][i].fatherName) {
            childrenData.push(this.resourceForm.value[field][i].item);
          }
        }
      }
    }
    console.log("childrenData: ", childrenData);
    if (this.currentAction == "new") {
      this.objectTratament(this.resourceForm.value);

      const resource: T = this.jsonDataToResourceFn(this.resourceForm.value);
      this.resourceService.create(resource).subscribe({
        next: (response) => {
          const className = (this.resource.constructor as any).name.slice(1);
          this.localStorageFormService.remove("new" + className);
          if (childrenData.length == 0) {
            this.actionsForSuccess(response);
            return;
          }
          //salvar os childrenData no banco de dados usando o id da entidade pai que foi salva antes
          for (let i = 0; i < childrenData.length; i++) {
            console.log(response.id);
            console.log(className);
            childrenData[i].item[className] = response.id;
            console.log(childrenData[i].item[className]);
            let url = environment.backendUrl + '/' + childrenData[i].apiUrl;
            this.objectTratament(childrenData[i].item);
            this.http.post(url, childrenData[i].item).subscribe({
              next: (response) => {
                console.log("Response: ", response);
              },
              error: (error) => console.log("Error: ", error)
            });
          }
          this.actionsForSuccess(response);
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
  updateFormWithChild() {
    let childrenData = [];
    console.log("ResourceForm no update com filho: ", this.resourceForm.value);

    this.submittingForm = true;

    // Extrai os filhos, mas apenas os que ainda existem no inputValue
    for (let field in this.resourceForm.value) {
      if (Array.isArray(this.resourceForm.value[field])) {
        for (let i = 0; i < this.resourceForm.value[field].length; i++) {
          const child = this.resourceForm.value[field][i];
          if (child.fatherName && child.item) {
            // Filtra os subitens/deletados usando inputValue atual
            const currentItem = (this.inputValue.value as any[]).find(iv => iv.id === child.item.id);
            if (currentItem) {
              childrenData.push({ ...child, item: currentItem });
            }
          }
        }
      }
    }

    // 1️⃣ Salva o pai primeiro
    const resource: T = this.jsonDataToResourceFn(this.resourceForm.value);
    this.objectTratament(resource);
    console.log("Resource tratado para update:", resource);

    this.resourceService.update(resource.id, resource).subscribe({
      next: (response) => {
        console.log("Response do pai:", response);
        this.resource = response;
        this.actionsForSuccess(response);

        // 2️⃣ Salva os filhos existentes
        if (childrenData.length === 0) return;

        const className = (this.resource.constructor as any).name.slice(1);
        for (let i = 0; i < childrenData.length; i++) {
          childrenData[i].item[className] = this.resource.id;
          let url = `${environment.backendUrl}/${childrenData[i].apiUrl}`;
          console.log(url)
          this.objectTratament(childrenData[i].item);
          this.http.post(url, childrenData[i].item).subscribe({
            next: (res) => console.log("Response filho:", res),
            error: (err) => console.log("Error filho:", err)
          });
        }
      },
      error: (error) => this.actionsForError(error)
    });
  }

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
    console.log("ResourceForm: ", this.resourceForm.value);
    console.log("ResourceForm: item ", this.resourceForm.value.item);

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
    console.log("[DEBUG FORM objectTratament] Iniciando tratamento do formulário:", resourceForm);
    for (let field in resourceForm) {
      if (resourceForm[field] instanceof Object) {
        // console.log("é um objeto o campo: ", resourceForm[field]);
        if (resourceForm[field] instanceof Array) {
          // 1. Defina TODOS os campos que são arrays de objetos complexos
          const nestedArrayFields = ['sessoes', 'transmissao', 'subitens', 'alternativas'];

          // 2. Verifique se o campo atual está nessa lista
          if (nestedArrayFields.includes(field)) {
            console.log(`[DEBUG FORM objectTratament] Campo de subform ${field} detectado - preservando estrutura aninhada`); resourceForm[field] = resourceForm[field].map((value) => {
              // Se é string, mantém como está (compatibilidade)
              if (typeof value === 'string') {
                return value;
              }
              // Se é objeto, processa recursivamente mas preserva estrutura
              if (typeof value === 'object') {
                let processedValue = { ...value };

                // Para transmissões, processa recursivamente mas expande contatos de IDs para objetos
                if (field === 'transmissao' && processedValue.contato && Array.isArray(processedValue.contato)) {
                  console.log(`[DEBUG FORM objectTratament] Transmissão com contatos detectada - expandindo contatos de IDs para objetos`);
                  processedValue.contato = processedValue.contato.map((contato) => {
                    if (typeof contato === 'string' && contato.startsWith('local-')) {
                      // Contato como ID - precisa expandir para objeto completo
                      console.log(`[DEBUG FORM objectTratament] Expandindo contato ID: ${contato}`);
                      const contatoExpandido = this.buscarContatoNoFormulario(contato, resourceForm);
                      if (contatoExpandido) {
                        console.log(`[DEBUG FORM objectTratament] ✓ Contato expandido:`, contatoExpandido);
                        return contatoExpandido;
                      } else {
                        console.log(`[DEBUG FORM objectTratament] ✗ Contato não encontrado, mantendo ID:`, contato);
                        return contato;
                      }
                    } else if (typeof contato === 'object') {
                      // Já é objeto - preserva
                      return contato;
                    }
                    return contato;
                  });
                } else {
                  // Para outros campos, aplica processamento normal
                  this.objectTratament(processedValue);
                }

                return processedValue;
              }
              return value;
            });
          } else {
            // Para outros arrays, aplica lógica normal
            resourceForm[field] = resourceForm[field].map((value) => {
              // Se o item tem ID, substitui pelo ID apenas
              if (value.id != undefined && value.id != null) {
                return value.id;
              }
              // Se não tem ID, é um novo registro - preserva a estrutura completa
              // mas processa recursivamente os subobjetos
              if (typeof value === 'object') {
                let processedValue = { ...value };
                this.objectTratament(processedValue);
                return processedValue;
              }
              return value;
            });
          }
        } else {
          if (resourceForm[field].id == undefined || resourceForm[field].id == null) {
            // Se não tem ID, é um novo objeto - processa recursivamente
            if (typeof resourceForm[field] === 'object') {
              this.objectTratament(resourceForm[field]);
            }
            continue;
          }
          resourceForm[field] = resourceForm[field].id;
        }
      }
    }
  }

  protected deleteResource() {
    const resource: T = this.jsonDataToResourceFn(this.resourceForm.value);

    this.resourceService.delete(resource.id).subscribe({
      next: (response) => this.actionsForSuccess(response),
      error: (error) => this.actionsForError(error)
    });
  }

  protected actionsForSuccess(resource: T) {
    console.log(resource);

    alert(this.translocoService.translate("componentsBase.Alerts.defaultSuccessMessage"));

    // aguarda o próximo tick do JS para garantir que o histórico foi registrado
    Promise.resolve().then(() => {
      const previousUrl = this.navigationHistoryService.getPreviousUrl();
      if (previousUrl) {
        console.log('[DEBUG] Voltando para rota anterior:', previousUrl);
        this.router.navigateByUrl(previousUrl);
      } else {
        const baseComponentPath: string = this.route.snapshot.parent?.url[0]?.path || '/';
        this.router.navigateByUrl(baseComponentPath, { skipLocationChange: false }).then(() =>
          this.router.navigate([baseComponentPath])
        );
      }
    });
  }

  protected actionsForError(error: any) {
    let errorMessage = 'Erro desconhecido';

    if (error.error?.message) {
      if (typeof error.error.message === 'string') {
        errorMessage = error.error.message;
      } else if (typeof error.error.message === 'object') {
        // Converte objeto em string JSON ou pega campos específicos
        errorMessage = JSON.stringify(error.error.message);
      }
    }

    console.error('Erro recebido: ', error);
    this.matSnackBar.open(errorMessage, 'Fechar', { duration: 3000 });
  }

  /**
   * Busca dados completos de um contato pelo ID no formulário
   */
  private buscarContatoNoFormulario(contatoId: string, formulario: any): any {
    console.log(`[DEBUG FORM] buscarContatoNoFormulario: Buscando ${contatoId}`);

    try {
      // Primeiro, procura no objeto formulário passado
      for (const [fieldName, fieldValue] of Object.entries(formulario)) {
        if (Array.isArray(fieldValue)) {
          console.log(`[DEBUG FORM] buscarContatoNoFormulario: Verificando campo ${fieldName} com ${fieldValue.length} itens`);

          for (const item of fieldValue) {
            if (item && typeof item === 'object' && item.id === contatoId) {
              console.log(`[DEBUG FORM] buscarContatoNoFormulario: ✓ Contato encontrado no campo ${fieldName}:`, item);
              // Remove o ID local e retorna uma cópia limpa
              const { id, ...contatoLimpo } = item;
              return { ...contatoLimpo, id: null }; // ID null para novos registros
            }
          }
        }
      }

      // Se não encontrou, procura no resourceForm (FormGroup do Angular)
      if (this.resourceForm && this.resourceForm.value) {
        console.log(`[DEBUG FORM] buscarContatoNoFormulario: Procurando no resourceForm.value`);

        for (const [fieldName, fieldValue] of Object.entries(this.resourceForm.value)) {
          if (Array.isArray(fieldValue)) {
            console.log(`[DEBUG FORM] buscarContatoNoFormulario: Verificando resourceForm campo ${fieldName} com ${fieldValue.length} itens`);

            for (const item of fieldValue) {
              if (item && typeof item === 'object' && item.id === contatoId) {
                console.log(`[DEBUG FORM] buscarContatoNoFormulario: ✓ Contato encontrado no resourceForm campo ${fieldName}:`, item);
                // Remove o ID local e retorna uma cópia limpa
                const { id, ...contatoLimpo } = item;
                return { ...contatoLimpo, id: null }; // ID null para novos registros
              }
            }
          }
        }
      }

      // Se ainda não encontrou, verifica se existe um campo específico 'contato'
      if (this.resourceForm && this.resourceForm.get('contato')) {
        const contatoControl = this.resourceForm.get('contato');
        if (contatoControl && Array.isArray(contatoControl.value)) {
          console.log(`[DEBUG FORM] buscarContatoNoFormulario: Verificando controle 'contato' específico com ${contatoControl.value.length} itens`);

          for (const item of contatoControl.value) {
            if (item && typeof item === 'object' && item.id === contatoId) {
              console.log(`[DEBUG FORM] buscarContatoNoFormulario: ✓ Contato encontrado no controle 'contato':`, item);
              // Remove o ID local e retorna uma cópia limpa
              const { id, ...contatoLimpo } = item;
              return { ...contatoLimpo, id: null }; // ID null para novos registros
            }
          }
        }
      }

      console.log(`[DEBUG FORM] buscarContatoNoFormulario: Contato ${contatoId} não encontrado em lugar algum`);
      console.log(`[DEBUG FORM] buscarContatoNoFormulario: Campos disponíveis no formulário:`, Object.keys(formulario));
      if (this.resourceForm && this.resourceForm.value) {
        console.log(`[DEBUG FORM] buscarContatoNoFormulario: Campos disponíveis no resourceForm:`, Object.keys(this.resourceForm.value));
      }
      return null;

    } catch (error) {
      console.error(`[DEBUG FORM] buscarContatoNoFormulario: Erro:`, error);
      return null;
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

  ngOnDestroy(): void {
    this.ngUnsubscribe.next(null);
    this.ngUnsubscribe.complete();
    window.removeEventListener('online', this.handleOnlineStatus);
    window.removeEventListener('offline', this.handleOfflineStatus);
  }
}