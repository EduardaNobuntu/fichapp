import { HttpClient } from '@angular/common/http';
import { ExcelUploadService } from 'app/shared/services/excel-upload.service';
import { AfterViewInit, Component, ComponentFactoryResolver, EventEmitter, Inject, Injector, Input, OnInit, Optional, Output, ViewChild, ViewContainerRef, ViewChildren, QueryList, ElementRef, ChangeDetectorRef } from '@angular/core';
import { MatDialog, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoService } from '@ngneat/transloco';
import { IPageStructure, IPageStructureAttribute } from 'app/shared/models/pageStructure';
import { environment } from 'environments/environment';
import { forkJoin, map, Observable, Subject, take, takeUntil } from 'rxjs';
import { IDefaultListComponentDialogConfig, DefaultListComponent } from '../default-list/default-list.component';
import { ISearchableField } from '../search-input-field/search-input-field.component';
import { FormGeneratorService } from 'app/shared/services/form-generator.service';
import { FormSpaceBuildComponent } from '../form-space-build/form-space-build.component';
import { FormArray, FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { SelectableCardComponent } from '../selectable-card/selectable-card.component';
import { OnlineOfflineService } from 'app/shared/services/online-offline.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SubFormField } from '../subform/subform-field';
import { TempSubformBufferService } from 'app/shared/services/temp-subform-buffer.service';

@Component({
  selector: 'app-subform-composite',
  templateUrl: './subform-composite.component.html',
  styleUrl: './subform-composite.component.scss'
})
export class SubformCompositeComponent implements AfterViewInit {
  groupedItems: { [sessao: string]: any[] } = {};
  creationAlreadyHandled: boolean;
  get groupedSessionKeys(): string[] {
    return Object.keys(this.groupedItems);
  }
  importedItems: any[] = [];
  /**
   * Lista de objetos de sessão vindos do backend, cada um com id e tituloSessao
   * Exemplo: [{id: 1, tituloSessao: 'Sessão 1'}, ...]
   */
  @Input() sessionObjects: { id: number, tituloSessao: string }[] = [];
  @Input() itemsDisplayed: any[] = [];
  @Input() columnsQuantity: number = 1;
  @Input() displayedfieldsName: string[] | null;
  @Input() fieldsType: string[];
  @Input() objectDisplayedValue: string[]
  @Input() userConfig: any;
  @Input() isSelectable: boolean = true;
  @Input() selectedItemsLimit: number | null = null;
  @Input() index: number;
  objectKeys = Object.keys;

  /**
   * Campo que saída para os valores que foram selecionados.
   */
  @Output() eventSelectedValues = new EventEmitter<any[]>();
  @Input() apiUrl!: string;
  @Input() searchableFields: ISearchableField[] | null = null;
  /**
  * Número máximo de itens que serão renderizados na lista.\
  * @example 3
  */
  @Input() maxDisplayedItems: number = 25;

  /**
   * Controla se o botão de upload de .xlsx deve ser exibido
   */
  @Input() showXlsxUpload: boolean;

  @Input() className!: string;
  @Input() isAbleToCreate: boolean = true;
  @Input() isAbleToEdit: boolean = true;
  @Input() isAbleToDelete: boolean = true;
  /**
   * Subject responsável por remover os observadores que estão rodando na pagina no momento do componente ser deletado.
   */
  private ngUnsubscribe = new Subject();

  /**
   * Itens da lista selecionados
   * @example [{'id':'1', 'nome':'aba'}, {'id':'2', 'nome':'Carlos'}]
   */
  selectedItems: any[] = [];
  /**
   * Lista com os componentes que estão sendo renderizados na lista.
   */
  private componentsCreatedList: any[] = [];

  /**
   * Lista com os componentes criados para cada sessão
   */
  private sessionComponentsMap: Map<number, any[]> = new Map();
  /**
   * Estado do checkBox que seleciona todos os itens da lista.
   */
  selectAllCheckBox: boolean = false;
  filteredItems: any[] = []; // array na classe para armazenar os itens filtrados

  /**
   * Estado que informa se o componente atual foi aberto por meio de um Dialog.
   * @example "true" ou "false"
   */
  isOpenedOnDialog: boolean = false;
  @Input() dataToCreatePage: IPageStructure;
  /**
   * Rota que levará para pagina da classe
   */
  @Input() route: string;
  @Input() isEnabledToGetDataFromAPI: boolean = true;
  /**
   * Define se o menu é fixado na tela
   */
  @Input() menuIsFixedOnScreen: boolean = true;
  @Input() useFormOnDialog: boolean = true;
  @Input() tableComposite: any[] = [];

  isLoading: boolean = true;
  subClassJSONDictionary: IPageStructure;

  @ViewChild('placeToRender', { read: ViewContainerRef }) target!: ViewContainerRef;
  @ViewChildren('sessionCardContainer', { read: ElementRef }) sessionContainers!: QueryList<ElementRef>;

  protected router: Router;
  private http: HttpClient;
  private excelUploadService: ExcelUploadService;
  private translocoService: TranslocoService;
  private matDialog: MatDialog;
  protected activatedRoute: ActivatedRoute;
  currentAction: string;
  protected formBuilder: FormBuilder;
  createdSubClass: any[] = [];
  resourceForm: any;
  public inputValue: FormControl<object[]> = new FormControl<object[]>([]);
  private isOnline: boolean;

  // Propriedade para controlar se deve mostrar botão extra baseado em withSession
  hasWithSession: boolean = false;

  // Propriedades para controlar as sessões
  sessions: any[][] = [];
  sessionTitles: string[] = []; // Títulos das sessões para usar como identificador
  currentSessionIndex: number = 0;
  private bufferKey: string;

  /**
   * Converte título de sessão para ID numérico (compatibilidade com DB)
   * Procura o título no array sessionTitles e retorna o ID baseado no índice
   */
  private getSessionIdFromTitle(sessionTitle: string): number {
    console.log(`[DEBUG] getSessionIdFromTitle chamado com: "${sessionTitle}"`);
    console.log(`[DEBUG] sessionTitles atuais:`, this.sessionTitles);

    // Procura o título exato no array de títulos
    const sessionIndex = this.sessionTitles.findIndex(title => title === sessionTitle);
    console.log(`[DEBUG] Índice encontrado para "${sessionTitle}": ${sessionIndex}`);

    if (sessionIndex !== -1) {
      const sessionId = sessionIndex + 1; // ID baseado no índice (1, 2, 3...)
      console.log(`[DEBUG] Retornando ID baseado no índice: ${sessionId}`);
      return sessionId;
    }

    // Se não encontrou o título, verifica se o título segue o padrão "Sessão X - [título]"
    const patternMatch = sessionTitle.match(/^Sessão (\d+)(?:\s*-\s*(.+))?$/);
    if (patternMatch) {
      const sessionId = parseInt(patternMatch[1]);
      console.log(`[DEBUG] ID extraído do padrão "Sessão X": ${sessionId}`);
      return sessionId;
    }

    // Fallback: se não encontrou nada, assume que é a primeira sessão
    console.log(`[DEBUG] Usando fallback, retornando ID 1`);
    return 1;
  }

  onXlsxSelected(event: Event, sessao: string, index: number): void {
    const input = event.target as HTMLInputElement;
    console.log('[DEBUG] onXlsxSelected chamado para sessão:', sessao);
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      // Injeta o serviço se ainda não foi injetado
      if (!this.excelUploadService) {
        this.excelUploadService = this.injector.get(ExcelUploadService);
      }
      this.excelUploadService.uploadExcel(file, this.className).subscribe({
        next: (res) => {
          // Se o backend retornou um objeto com array de itens, armazene e exiba
          if (res && Array.isArray(res.itens)) {
            console.log('[DEBUG] Itens recebidos do backend:', res.itens);
            this.importedItems = res.itens;
            // Para cada item, define o campo 'sessao' igual ao valor de sessao/tituloSessao
            res.itens.forEach(item => {
              // Sempre usa o valor de sessao recebido na função
              item.sessao = sessao || 'Sem Sessão';
            });

            // Adiciona apenas os itens da sessão atual em subitens, não o objeto agrupado
            this.itemsDisplayed[index].subitens = res.itens;
            console.log('Subitens definidos para a sessão:', this.itemsDisplayed[index].subitens);

            this.updateInputValue();
            this.recreateItemsDisplay();

            // Percorre cada grupo e aplica objectTratament em cada item
            Object.keys(this.groupedItems).forEach(key => {
              this.groupedItems[key] = this.groupedItems[key].map(item => this.objectTratament(item));
            });


            this.matSnackBar.open('Itens importados! Reveja antes de salvar.', 'Fechar', { duration: 3000 });
          } else {
            this.matSnackBar.open('Upload realizado, mas nenhum item foi importado.', 'Fechar', { duration: 3000 });
          }
        },
        error: (err) => {
          this.matSnackBar.open('Erro ao importar itens!', 'Fechar', { duration: 3000 });
        }
      });
    }
  }

  /**
   * Obtém título da sessão baseado no índice
   */
  getSessionTitle(sessionIndex: number): string {
    // Se há um título personalizado, usa ele; senão usa o padrão
    const customTitle = this.sessionTitles && this.sessionTitles[sessionIndex];
    if (customTitle && customTitle.trim() !== '') {
      return `Sessão ${sessionIndex + 1} - ${customTitle}`;
    }
    return `Sessão ${sessionIndex + 1}`;
  }

  /**
   * Extrai o título da sessão de um objeto ou string
   */
  extractSessionTitle(sessao: any): string {
    if (!sessao) return '';

    // Se é um objeto com tituloSessao
    if (typeof sessao === 'object' && sessao.tituloSessao) {
      return sessao.tituloSessao;
    }

    // Se é uma string
    if (typeof sessao === 'string') {
      return sessao;
    }

    // Se é um número (ID da sessão)
    if (typeof sessao === 'number') {
      return `Sessão ${sessao}`;
    }

    return '';
  }

  constructor(
    protected injector: Injector,
    private formGeneratorService: FormGeneratorService,
    private resolver: ComponentFactoryResolver,
    private matSnackBar: MatSnackBar,
    @Optional() @Inject(MAT_DIALOG_DATA) public dialogInjectorData: IDefaultListComponentDialogConfig,
    private onlineOfflineService: OnlineOfflineService,
    @Optional() private matDialogComponentRef: MatDialogRef<DefaultListComponent>,
    private cdr: ChangeDetectorRef,
    private tempBuffer: TempSubformBufferService // <<< adicione aqui

  ) {
    this.activatedRoute = this.injector.get(ActivatedRoute);
    this.router = this.injector.get(Router);
    this.http = this.injector.get(HttpClient);
    this.translocoService = this.injector.get(TranslocoService);
    this.matDialog = this.injector.get(MatDialog);

    if (matDialogComponentRef != null) {
      this.isOpenedOnDialog = true;
    }

    if (dialogInjectorData != null) {

      this.itemsDisplayed = dialogInjectorData.itemsDisplayed;
      this.columnsQuantity = dialogInjectorData.columnsQuantity;
      this.displayedfieldsName = dialogInjectorData.displayedfieldsName;
      this.fieldsType = dialogInjectorData.fieldsType;
      this.objectDisplayedValue = dialogInjectorData.objectDisplayedValue;
      this.userConfig = dialogInjectorData.userConfig;
      this.searchableFields = dialogInjectorData.searchableFields;
      if (dialogInjectorData.selectedItemsLimit >= 0) {
        this.selectedItemsLimit = dialogInjectorData.selectedItemsLimit;
      }
      this.apiUrl = dialogInjectorData.apiUrl;
      this.isSelectable = dialogInjectorData.isSelectable;
      this.className = dialogInjectorData.className;
      this.isAbleToCreate = dialogInjectorData.isAbleToCreate;
      this.isAbleToEdit = dialogInjectorData.isAbleToEdit;
      this.dataToCreatePage = dialogInjectorData.dataToCreatePage;
      this.useFormOnDialog = dialogInjectorData.useFormOnDialog;
      this.isEnabledToGetDataFromAPI = dialogInjectorData.isEnabledToGetDataFromAPI;
    }

  }

  // Adiciona um item e faz log no console
  public lastSubFormField: SubFormField | null = null;

// Variável de classe (declare lá em cima junto com as outras)
isOpeningDialog: boolean = false;

onAddItem(index: number) {
  const fixedIndex = index; 

  try {
    let attributesArr = [];
    if (this.tableComposite && this.tableComposite.length > 0) {
      const composite = this.tableComposite[0];
      if (Array.isArray(composite.attributes)) {
        attributesArr = composite.attributes;
      } else if (Array.isArray(composite.properties)) {
        attributesArr = composite.properties;
      } else if (composite.properties && typeof composite.properties === 'object') {
        attributesArr = Object.values(composite.properties);
      }
    }

    const composite = this.tableComposite?.[0] ?? {};

    const pageStructure = {
      config: {
        addNew: composite.addNew ?? false,
        apiUrl: composite.apiUrl ?? '',
        columnsQuantity: composite.columnsQuantity ?? 1,
        delete: true,
        description: composite.description ?? '',
        edit: true,
        filter: true,
        isFormStepper: composite.isFormStepper ?? false,
        isLinearFormStepper: composite.isLinearFormStepper ?? false,
        localStorage: true,
        modified: new Date(),
        name: composite.name ?? '',
        route: composite.route ?? '',
        searchableFields: composite.searchableFields ?? [],
        title: composite.title ?? '',
        itemid: composite.itemid ?? '',
        limiteOfChars: composite.limiteOfChars ?? 255,
        steps: composite.steps ?? [],
        isFormSession: composite.isFormSession ?? false,
        withChildren: composite.withChildren
      },
      attributes: attributesArr
    };

    this.lastSubFormField = new SubFormField(pageStructure);

    const DIALOG_ID = 'add-item-dialog-' + new Date().getTime();
    this.isOpeningDialog = true;
    const dialogRef = this.matDialog.open(FormSpaceBuildComponent, {
      id: DIALOG_ID,
      width: '80vw',
      maxHeight: '95vh',
      data: {
        dataToCreatePage: pageStructure,
        currentFormAction: 'new',
        submitFormFunction: (this.submitForm.bind(this)),
        returnFormFunction: () => dialogRef.close()
      }
    });

    dialogRef.afterClosed().subscribe(() => {
      this.isOpeningDialog = false;
    });

  } catch (error) {
    console.error("Erro ao abrir dialog:", error);
    this.isOpeningDialog = false;
  }
}

  ngAfterViewInit(): void {
    this.isLoading = false;
    this.setCurrentAction();
    this.checkForWithSession();
      this.resourceForm = new FormGroup({});

    if (this.hasWithSession && this.sessions.length === 0) {
      this.sessions.push([]);
      this.sessionTitles.push('');
    }

    (window as any).createItemInSession = (sessionIndex: number) => {
      this.createItemInSession(sessionIndex);
    };

    (window as any).addSessionItem = (sessionIndex: number, itemIndex: number) => {
      const item = this.sessions[sessionIndex][itemIndex];
      this.onAddItem(item);
    };

    console.log(this.itemsDisplayed);
  }

  checkForWithSession() {
    if (this.dataToCreatePage?.attributes && this.index !== undefined) {
      // Verificar especificamente o atributo do índice atual
      const currentAttribute = this.dataToCreatePage.attributes[this.index];
      if (currentAttribute) {
        this.hasWithSession = currentAttribute.type === 'subform' && currentAttribute.withSession === true;
      } else {
        this.hasWithSession = false;
      }
    } else {
      console.log('Nenhum dataToCreatePage.attributes encontrado ou index não definido');
      this.hasWithSession = false;
    }
  }

  /**
   * Método chamado quando o botão extra for clicado (para atributos com withSession)
   * Cria uma nova sessão para organizar os itens
   */
  async onWithSessionButtonClick() {
    console.log('Criando nova sessão...');

    try {
      if (this.sessions.length === 0) {
        this.sessions.push([...this.itemsDisplayed]);
        console.log('Primeira sessão criada');
      }

      this.sessions.push([]);
      this.currentSessionIndex = this.sessions.length - 1;

      console.log('Nova sessão criada');
      console.log('Total de sessões:', this.sessions.length);

      this.itemsDisplayed = [];
      this.recreateItemsDisplay();
    } catch (error) {
      console.error('Erro ao criar sessão:', error);
      this.matSnackBar.open('Erro ao criar sessão!', 'Fechar', {
        duration: 2000,
      });
    }
  }

  /**
   * Adiciona uma nova sessão dinamicamente
   */
  async addNewSession() {
    try {
      // Inicializa com a primeira sessão se não existir
      if (this.sessions.length === 0) {
        this.sessions.push([]);
        this.sessionTitles.push(''); // Adiciona título vazio para a primeira sessão
      }

      // Cria uma nova sessão
      this.sessions.push([]);
      this.sessionTitles.push(''); // Adiciona título vazio para a nova sessão
      this.currentSessionIndex = this.sessions.length - 1;

      console.log('Nova sessão criada');

      // Recria a visualização para incluir a nova sessão
      this.updateItemsDisplayedFromAllSessions();
    } catch (error) {
      console.error('Erro ao adicionar nova sessão:', error);
      this.matSnackBar.open('Erro ao criar nova sessão!', 'Fechar', {
        duration: 2000,
      });
    }
  }

  /**
   * Atualiza o título de uma sessão específica
   */
  updateSessionTitle(sessionIndex: number, event: any) {
    const newTitle = event.target.value;

    console.log(`[DEBUG] Atualizando título da sessão ${sessionIndex + 1} para: "${newTitle}"`);
    console.log(`[DEBUG] sessionTitles antes da atualização:`, this.sessionTitles);

    // Garante que o array sessionTitles tenha o tamanho correto
    while (this.sessionTitles.length <= sessionIndex) {
      this.sessionTitles.push('');
    }

    this.sessionTitles[sessionIndex] = newTitle;
    console.log(`[DEBUG] sessionTitles após atualização:`, this.sessionTitles);

    // Salva o título personalizado (se implementado no backend)
    this.saveCustomTitleToBackend(sessionIndex, newTitle);

    // Atualiza os itens displayed com o novo título
    this.updateItemsDisplayedFromAllSessions();
  }


  /**
   * Remove um item de todas as sessões
   */
  removeItemFromAllSessions(item: any) {
    for (let i = 0; i < this.sessions.length; i++) {
      this.sessions[i] = this.sessions[i].filter((element) => element.id !== item.id);
    }

    // Atualiza itemsDisplayed se necessário
    this.itemsDisplayed = this.itemsDisplayed.filter((element) => element.id !== item.id);
    this.updateInputValue();
  }

  /**
   * Seleciona uma sessão específica para trabalhar
   */
  selectSession(sessionIndex: number) {
    // Salva os itens atuais na sessão atual
    if (this.currentSessionIndex >= 0 && this.sessions[this.currentSessionIndex]) {
      this.sessions[this.currentSessionIndex] = [...this.itemsDisplayed];
    }

    // Muda para a nova sessão
    this.currentSessionIndex = sessionIndex;
    this.itemsDisplayed = [...this.sessions[sessionIndex]];

    console.log('Sessão selecionada:', sessionIndex);
    console.log('Itens da sessão:', this.itemsDisplayed);

    this.recreateItemsDisplay();
  }

  /**
   * Recria a exibição dos itens baseado na sessão atual
   */
  private recreateItemsDisplay() {
    if (this.subClassJSONDictionary) {
      const { itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm } = this.getAttributesToSubForm(this.subClassJSONDictionary);
      this.createItemsOnList(this.itemsDisplayed, itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm);
    }
  }



  /**
   * Função que irá instanciar os components Card na tela, com os dados dos itens.
   * Se hasWithSession for true, renderiza por sessão, senão renderiza na área principal
   */
  createItemsOnList(itemsDisplayed: any[], itemDisplayedOnSubFormType: string[], objectDisplayedValue: string[], attributesOnSubForm: any[] = []) {
    console.log('[DEBUG] createItemsOnList chamado com itens:', itemsDisplayed);
    // Limpa componentes anteriores
    this.componentsCreatedList = [];
    if (this.sessionComponentsMap && typeof this.sessionComponentsMap.clear === 'function') {
      this.sessionComponentsMap.clear();
    }
    if (this.hasWithSession && this.sessions.length > 0) {
      // Renderiza por sessão
      // this.createItemsPerSession(itemDisplayedOnSubFormType, objectDisplayedValue, attributesOnSubForm);
    } else {
      // Renderiza na área principal (comportamento original)
      if (this.target) {
        this.target.clear();
        this.createItemsInMainArea(itemsDisplayed, itemDisplayedOnSubFormType, objectDisplayedValue, attributesOnSubForm);
      }
    }
  }

  /**
   * Cria itens na área principal (comportamento original)
   */
  private createItemsInMainArea(itemsDisplayed: any[], itemDisplayedOnSubFormType: string[], objectDisplayedValue: string[], attributesOnSubForm: any[]) {
    for (let index = 0; index < itemsDisplayed.length; index++) {
      const componentCreated = this.target.createComponent(SelectableCardComponent).instance;
      this.setupCardComponent(componentCreated, itemsDisplayed[index], objectDisplayedValue, attributesOnSubForm);
      componentCreated.onAdd.subscribe((item: any) => {
        this.onAddItem(item);
      });
      this.componentsCreatedList.push(componentCreated);
    }
    // Garante atualização imediata da view
    this.cdr.detectChanges();
  }

  /**
   * Configura um componente de card com os dados necessários
   */
  private setupCardComponent(componentCreated: any, item: any, objectDisplayedValue: string[], attributesOnSubForm: any[]) {
    componentCreated.columnsQuantity = this.columnsQuantity;
    componentCreated.userConfig = this.userConfig;
    componentCreated.itemDisplayed = item;
    componentCreated.displayedfieldsName = this.displayedfieldsName;
    componentCreated.fieldsType = this.fieldsType;
    componentCreated.objectDisplayedValue = objectDisplayedValue;
    componentCreated.attributes = attributesOnSubForm;
    componentCreated.classFather = this.className;
    componentCreated.isSubForm = true;
    componentCreated.visibleList = this.getVisibleList();
    componentCreated.className = this.className;
    componentCreated.isEditable = true;

    componentCreated.eventClickToEdit.pipe(takeUntil(this.ngUnsubscribe)).subscribe((data) => {
      this.editItem(data)
    });

    this.selectItem(componentCreated);
  }

  selectItem(componentCreated: SelectableCardComponent) {
    componentCreated.eventOnSelect.pipe(takeUntil(this.ngUnsubscribe)).subscribe((data) => {
      this.checkItem(this.selectedItemsLimit, componentCreated, data);
    });
  }

  checkItem(selectedItemsLimit: number, componentCreated: SelectableCardComponent, data) {
    const dataIsSelected: boolean = this.selectedItems.some(item => item === data);

    if (this.selectedItems.length == this.itemsDisplayed.length - 1) {
      this.selectAllCheckBox = true;
    }

    //Se o componente não foi selencionado
    if (dataIsSelected == false) {

      if (selectedItemsLimit != null) {
        //Se o limite de itens selecionados não foi ultrapassado
        if (this.selectedItems.length < selectedItemsLimit) {
          this.selectedItems.push(data);//Seleciona o item
          componentCreated.isSelected = true;
        }
      } else {
        this.selectedItems.push(data);
        componentCreated.isSelected = true;
      }

    } else {
      if (this.selectAllCheckBox == true) {
        this.selectAllCheckBox = false;
      }
      this.selectedItems = this.selectedItems.filter(item => item !== data);
      componentCreated.isSelected = false;
    }
  }

  /**
   * Encaminha para pagina de edição.
   * @param item Dados do item que será alterado. @example [{"name":"Marie", "age":22}.
   */
  editItem(item: any) {
    let nameClass = this.dataToCreatePage.attributes[this.index].className;
    nameClass = nameClass.charAt(0).toLowerCase() + nameClass.slice(1);
    console.log(`/${nameClass}/${item.id}/edit`)
    if (this.useFormOnDialog) {
      // comportamento antigo
      // ... código atual que abre o FormSpaceBuildComponent ...
    } else {
      // comportamento novo — redireciona
      if (item && item.id) {
        this.router.navigate([`/${nameClass}/${item.id}/edit`]);
      } else {
        this.matSnackBar.open('Item sem ID, impossível editar.', 'Fechar', { duration: 3000 });
      }
    }
  }

  handleEdit(item: any) {
    // Pega a url atual (rota atual)
    const currentUrl = this.router.url;
    console.log('Rota atual:', currentUrl);
    console.log('Item a ser editado:', item);

    if (currentUrl.includes('/new')) {
      // Chama o diálogo de edição inline (função comentada)
      this.editItemInline(item);
    } else {
      // Chama o redirecionamento tradicional
      this.editItemNavigate(item);
    }
  }

  /** Função que abre o diálogo de edição */
  editItemInline(item: any) {
    let nameClass = this.dataToCreatePage.attributes[this.index].className;
    nameClass = nameClass.charAt(0).toLowerCase() + nameClass.slice(1);
    let jsonPath = environment.jsonPath + nameClass + ".json";
    console.log("entrou editItemInline", item, jsonPath)
    this.formGeneratorService.getJSONFromDicionario(jsonPath).pipe(takeUntil(this.ngUnsubscribe)).subscribe((JSONDictionary: any) => {
      this.subClassJSONDictionary = JSONDictionary;

      const dialogRef = this.matDialog.open(FormSpaceBuildComponent, {
        id: this.dataToCreatePage.attributes[this.index].name,
        maxHeight: '95vh',
        width: '80vw',
        data: {
          dataToCreatePage: JSONDictionary,
          currentFormAction: 'edit',
          itemToEdit: item,
          // ✅ Passa a referência do dialog (dialogRef) para a função de submit
          submitFormFunction: (JSONDictionary, formGroup, originalItem) => {
            this.submitEditForm(JSONDictionary, formGroup, originalItem, dialogRef);
          },
          deleteFormFunction: (item: any) => {
            this.itemsDisplayed = this.itemsDisplayed.filter((element) => element.id != item.id);
          },
          returnFormFunction: () => {
            dialogRef.close();
          },
        }
      });
      console.log("dialogRef", dialogRef)

      const instance = dialogRef.componentInstance as FormSpaceBuildComponent;
      console.log("instance", instance)
      instance.formIsReady.subscribe((isReady: boolean) => {
        if (isReady) {
          for (const key in item) {
            if (instance.resourceForm.controls[key]) {
              instance.resourceForm.controls[key].setValue(item[key]);
            } else {
              instance.resourceForm.addControl(key, new FormControl(item[key]));
            }
          }
        }
      });
    });
  }

  submitEditForm(JSONDictionary: IPageStructure, item: FormGroup, itemEdited: any, dialogRef: MatDialogRef<FormSpaceBuildComponent, any>) {
    if (itemEdited == null) return;
    console.log("submitEditForm", itemEdited.value);
    if (item.invalid) {
      item.markAllAsTouched();
      this.matSnackBar.open('Erro ao editar item!', 'Fechar', {
        duration: 2000,
      });
      return
    }
    this.editSubFormOffline(JSONDictionary, item, itemEdited.value, dialogRef);
  }

  editSubFormOffline(JSONDictionary: IPageStructure, item: any, itemEdited: any, dialogRef: MatDialogRef<FormSpaceBuildComponent, any>) {
    console.log("item to edit (original)", item);
    console.log("item edited (from form)", itemEdited);

    // 1. Crie o objeto final mesclado
    let mergedItem = { ...item, ...itemEdited };
    console.log("[DEBUG SUBFORM-COMPOSITE] Merged item ANTES da correção:", mergedItem);

    // 2. ✅ CORREÇÃO 1: Unificar a chave (de 'alternativa' para 'alternativas')
    // Seus logs mostram que 'itemEdited' vem com 'alternativa' (singular)
    if (mergedItem.alternativa && typeof mergedItem.alternativa === 'object') {
      console.log("[DEBUG SUBFORM-COMPOSITE] Corrigindo 'alternativa' -> 'alternativas'");
      mergedItem.alternativas = mergedItem.alternativa; // Copia o valor novo ("FEMININO1") para a chave correta
      delete mergedItem.alternativa; // Remove a chave errada (singular)
    }

    console.log("[DEBUG SUBFORM-COMPOSITE] Merged item DEPOIS da correção ('FEMININO1' deve estar em 'alternativas'):", mergedItem);


    // 3. Atualize o this.itemsDisplayed (para a UI)
    this.itemsDisplayed = this.itemsDisplayed.map((element) => {
      if (this.areSameItem(element, item)) {
        return mergedItem; // Salva o objeto CORRIGIDO
      }
      return element;
    });

    // 4. Prepare o novo valor para o FormControl PAI
    let currentValue = this.inputValue.value as any[] || [];
    const updatedValue = currentValue.map(i => {
      if (this.areSameItem(i, item)) {
        return mergedItem; // 👈 Salva o objeto CORRIGIDO
      }
      return i;
    });

    // 5. ✅ ATUALIZE O PAI (Esta é a única linha correta)
    this.inputValue.setValue(updatedValue);

    // 6. ✅✅✅ CORREÇÃO 2: REMOVA A CHAMADA CONFLITANTE
    // this.updateParentForm(); // 👈 ESTA LINHA ESTÁ DESTRUINDO SEUS DADOS. REMOVA ELA.

    // 7. Salve o buffer (com dados corrigidos)
    this.tempBuffer.save(this.bufferKey, this.itemsDisplayed);

    // 8. Recrie os cards na tela
    let { itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm } = this.getAttributesToSubForm(JSONDictionary);
    this.createItemsOnList(this.itemsDisplayed, itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm);

    // 9. Feche o dialog

    if (dialogRef) {
      dialogRef.close();
    } else {
      console.warn('[DEBUG] Nenhum dialogRef recebido para fechar');
    }
  }

  /**
   * Compara se dois itens representam o mesmo registro
   */
  private areSameItem(a: any, b: any): boolean {
    if (!a || !b) return false;
    if (a.id != null && b.id != null) return a.id === b.id;
    if (a.codigo != null && b.codigo != null) return a.codigo === b.codigo;
    try { return JSON.stringify(a) === JSON.stringify(b); } catch { return false; }
  }

  /**
   * Merge simples: reaplica edições locais existentes em this.itemsDisplayed sobre incoming
   * Prioriza o local (preserva edição); adiciona novos items do incoming.
   */
  private mergePreservingLocal(incoming: any[]): any[] {
    const local = this.itemsDisplayed || [];
    // se não há locais, retorna incoming
    if (!local || local.length === 0) return incoming.slice();

    // comece com incoming e sobreponha locais onde houver correspondência
    const result: any[] = incoming.slice();

    // para cada local: se corresponde a um incoming -> substitui incoming pelo local (mantém edição)
    // se local for novo (não está em incoming) -> adiciona ao resultado
    local.forEach(loc => {
      const idx = result.findIndex(r => this.areSameItem(r, loc));
      if (idx >= 0) {
        result[idx] = { ...result[idx], ...loc }; // mantém campos do local (editar conforme desejo)
      } else {
        result.push(loc);
      }
    });

    return result;
  }

  /** Função que faz navigate para página de edição */
  editItemNavigate(item: any) {
    const nameClass = this.dataToCreatePage.attributes[this.index].className;
    const apiUrl = this.dataToCreatePage.attributes[this.index].apiUrl || this.apiUrl;
    const frontUrl = apiUrl.replace(/^api\//, '');

    if (item && item.id) {
      const currentUrl = this.router.url; // pega a URL atual
      const editUrl = `/${frontUrl}/${item.id}/edit`;

      console.log('[DEBUG] Redirecionando para página de edição:', editUrl);
      this.router.navigate([editUrl], { queryParams: { returnUrl: currentUrl } });
    } else {
      this.matSnackBar.open('Não foi possível editar: item sem ID.', 'Fechar', { duration: 3000 });
    }
  }

  handleSubEdit(subItem: any, item: any) {
    // Pega a url atual (rota atual)
    const currentUrl = this.router.url;
    console.log("entrou")

    if (currentUrl.includes('/new')) {
      // Chama o diálogo de edição inline (função comentada)
      this.editSubItemInline(subItem, item);
    } else {
      // Chama o redirecionamento tradicional
      this.editSubItemNavigate(subItem, item);
    }
  }

  editSubItemNavigate(subItem: any, item: any) {
    let nameClass = this.tableComposite[0].className;
    nameClass = nameClass.charAt(0).toLowerCase() + nameClass.slice(1);

    // pega o apiUrl da tabela atual (ex: "api/itens")
    const apiUrl = this.tableComposite[0].apiUrl || this.apiUrl;

    // remove o prefixo "api/" se existir
    const frontUrl = apiUrl.replace(/^api\//, '');

    if (subItem && subItem.id) {
      const editUrl = `/${frontUrl}/${subItem.id}/edit`;
      console.log('[DEBUG] Redirecionando para página de edição:', editUrl);
      this.router.navigate([editUrl]);
    } else {
      this.matSnackBar.open('Não foi possível editar: item sem ID.', 'Fechar', {
        duration: 3000,
      });
    }
  }

  /* editSubItemInline(subItem: any, item: any) {
     let nameClass = this.tableComposite[0].className;
     nameClass = nameClass.charAt(0).toLowerCase() + nameClass.slice(1);
     const jsonPath = environment.jsonPath + nameClass + ".json";
     console.log(jsonPath)
 
     this.formGeneratorService.getJSONFromDicionario(jsonPath)
       .pipe(takeUntil(this.ngUnsubscribe))
       .subscribe((JSONDictionary: any) => {
         console.log(JSONDictionary)
         const dialogRef = this.matDialog.open(FormSpaceBuildComponent, {
           id: nameClass,
           maxHeight: '95vh',
           width: '80vw',
           data: {
             dataToCreatePage: JSONDictionary,
             currentFormAction: 'edit',
             submitFormFunction: this.submitSubEditForm.bind(this),
             itemToEdit: subItem,
             deleteFormFunction: (item: any) => {
               this.itemsDisplayed = this.itemsDisplayed.filter((element) => element.id != item.id);
             },
             returnFormFunction: () => {
               dialogRef.close();
             },
           }
         })
 
         const instance = dialogRef.componentInstance as FormSpaceBuildComponent;
 
         instance.formIsReady.subscribe((isReady: boolean) => {
           if (isReady) {
             for (const key in subItem) {
               const control = instance.resourceForm.get(key);
               const value = subItem[key];
 
               console.log(`🔹 [${key}]`, value);
 
               // 1️⃣ Se for array, cria FormArray de FormGroup
               if (Array.isArray(value)) {
                 const formArray = new FormArray(
                   value.map((item: any) => {
                     const group = new FormGroup(
                       Object.keys(item || {}).reduce((acc, k) => {
                         acc[k] = new FormControl(item[k]);
                         return acc;
                       }, {} as any)
                     );
                     return group;
                   })
                 );
 
                 console.log(`✅ Criando FormArray(${key}) com ${formArray.length} grupos`);
 
                 instance.resourceForm.setControl(key, formArray);
                 continue;
               }
 
               // 2️⃣ Campos normais
               if (control) {
                 control.setValue(value);
               } else {
                 instance.resourceForm.addControl(key, new FormControl(value));
               }
             }
 
             console.log('🧾 resourceForm final:', instance.resourceForm.value);
           }
         });
 
 
       });
   }*/

  onEditSession(item: any, index: number) {
    console.log('Editar sessão:', item, index);
    // abra modal de edição ou o que for necessário
  }

  onDeleteSession(item: any, index: number) {
    console.log('Excluir sessão:', item, index);
    // chame um service, confirmação etc.
  }


  editSubItemInline(subItem: any, item: any) {
    let nameClass = this.tableComposite[0].className;
    nameClass = nameClass.charAt(0).toLowerCase() + nameClass.slice(1);
    const jsonPath = environment.jsonPath + nameClass + ".json";
    console.log(this.tableComposite[0])
    console.log("entrou no editSubItemInline", jsonPath)
    this.formGeneratorService.getJSONFromDicionario(jsonPath)
      .pipe(takeUntil(this.ngUnsubscribe))
      .subscribe((JSONDictionary: any) => {
        console.log(JSONDictionary)
        const dialogRef = this.matDialog.open(FormSpaceBuildComponent, {
          id: nameClass,
          maxHeight: '95vh', // Altura máxima de 90% da tela
          width: '80vw',      // Largura de 80% da tela
          data: {
            dataToCreatePage: JSONDictionary,
            currentFormAction: 'edit',
            submitFormFunction: this.submitSubEditForm.bind(this),
            itemToEdit: subItem,
            deleteFormFunction: (item: any) => {
              this.itemsDisplayed = this.itemsDisplayed.filter((element) => element.id != item.id);
            },
            returnFormFunction: () => {
              dialogRef.close();
            },
          }
        })
        const instance = dialogRef.componentInstance as FormSpaceBuildComponent;

        instance.formIsReady.subscribe((isReady: boolean) => {
          if (isReady) {
            for (const key in subItem) {
              console.log(`🔹 [${key}]`, subItem[key]);
              if (instance.resourceForm.controls[key]) {
                instance.resourceForm.controls[key].setValue(subItem[key]);
              } else {
                instance.resourceForm.addControl(key, new FormControl(subItem[key]));
              }
            }
          }
        });
      });
  }


  submitSubEditForm(JSONDictionary: IPageStructure, item: FormGroup, itemEdited: any) {
    if (itemEdited == null) return;

    if (item.invalid) {
      item.markAllAsTouched();
      this.matSnackBar.open('Erro ao editar item!', 'Fechar', {
        duration: 2000,
      });
      return
    }
    this.editSubFormChildOffline(JSONDictionary, item, itemEdited.value);
  }

  editSubFormChildOffline(JSONDictionary: IPageStructure, itemOriginal: any, itemEdited: any) {
    // 1️⃣ Trata o objeto (se necessário)
    const valueToInput = this.objectTratament({ ...itemEdited });

    // 2️⃣ Atualiza inputValue (FormControl/FormArray)
    const currentValue: any[] = Array.isArray(this.inputValue.value) ? [...this.inputValue.value] : [];
    console.log('[DEBUG] currentValue antes da edição:', currentValue);

    const updatedInputValue = currentValue.map(item => {
      if (item.subitens && item.subitens.length > 0) {
        const updatedSubitens = item.subitens.map(sub =>
          sub.codigo === itemEdited.codigo ? { ...sub, ...itemEdited } : sub
        );
        return { ...item, subitens: updatedSubitens };
      }
      return item;
    });

    this.inputValue.setValue(updatedInputValue);
    this.inputValue.markAsDirty();
    this.inputValue.updateValueAndValidity();

    // 3️⃣ Atualiza itemsDisplayed
    this.itemsDisplayed = this.itemsDisplayed.map(item => {
      if (item.subitens && item.subitens.length > 0) {
        const updatedSubitens = item.subitens.map(sub =>
          sub.codigo === itemEdited.codigo ? { ...sub, ...itemEdited } : sub
        );
        return { ...item, subitens: updatedSubitens };
      }
      return item;
    });

    // 4️⃣ Atualiza resourceForm (substituindo o array inteiro)
    if (this.resourceForm.get('item')) {
      const updatedItems = this.resourceForm.value.item.map(i =>
        i.codigo === itemEdited.codigo ? { ...i, ...itemEdited } : i
      );
      this.resourceForm.patchValue({ item: updatedItems });
      this.resourceForm.markAsDirty();
      this.resourceForm.updateValueAndValidity();
    }

    console.log('[DEBUG] resourceForm atualizado:', this.resourceForm.value);

    // 5️⃣ Atualiza visualização da lista (opcional)
    const { itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm } =
      this.getAttributesToSubForm(JSONDictionary);

    this.createItemsOnList(
      this.itemsDisplayed,
      itemDisplayedOnSubFormType,
      objectDisplayedValueOnSubForm,
      attributesOnSubForm
    );

    // 6️⃣ Fecha o diálogo
    const dialogId = JSONDictionary.config.name?.toLowerCase();
    const dialogRef = this.matDialog.getDialogById(dialogId);
    if (dialogRef) {
      dialogRef.close();
      console.log(`[DEBUG] Diálogo fechado: ${dialogId}`);
    } else {
      console.warn(`[DEBUG] Nenhum diálogo encontrado com ID: ${dialogId}`);
    }
  }

  /**
   * Abre o formulário em popUp/dialog tanto para criação.
   * @param sessionIndex Índice da sessão onde o item será adicionado (opcional)
   */
  openFormOnDialog(sessionIndex?: number) {
    let nameClass = '';

    if (this.dataToCreatePage.config.withChildren) {
      nameClass = this.dataToCreatePage.config.name;
    } else {
      // REMOVIDO O 'let' AQUI: Usa a variável criada na linha 6
      nameClass = this.dataToCreatePage.attributes[this.index].className;
    }

    // Aplica a formatação (primeira letra minúscula)
    nameClass = nameClass.charAt(0).toLowerCase() + nameClass.slice(1);

    console.log("nameClass processada:", nameClass);
    let jsonPath = environment.jsonPath + nameClass + ".json";
    console.log("jsonPath:", jsonPath)

    this.formGeneratorService.getJSONFromDicionario(jsonPath)
      .pipe(takeUntil(this.ngUnsubscribe))
      .subscribe((JSONDictionary: any) => {

        this.subClassJSONDictionary = JSONDictionary;

        const dialogRef = this.matDialog.open(FormSpaceBuildComponent, {
          id: this.dataToCreatePage.attributes[this.index].name,
          maxHeight: '95vh',
          width: '80vw',
          data: {
            dataToCreatePage: JSONDictionary,
            currentFormAction: 'new',

            // --- MUDANÇA AQUI ---
            submitFormFunction: (json: IPageStructure, item: FormGroup) => {

              // Passamos uma função de Callback (4º parâmetro) que fecha o dialog
              this.submitForm(json, item, sessionIndex, () => {

                // O setTimeout aqui resolve o bug da tela travada
                setTimeout(() => {
                  dialogRef.close();
                }, 200);

              });
            },
            // --------------------

            formBuilder: this.resourceForm,
            deleteFormFunction: (item: any) => {
              this.removeItemFromAllSessions(item);
            },
            returnFormFunction: () => {
              dialogRef.close();
            }
          }
        })
      });
  }

  // Adicione o parâmetro closeCallback no final (opcional para não quebrar outras chamadas)
  async submitForm(JSONDictionary: IPageStructure, item: FormGroup, sessionIndex?: number, closeCallback?: () => void) {
    if (item == null) return;

    // Repassa o closeCallback para o método que realmente faz a validação e inserção
    await this.createSubFormOffline(JSONDictionary, item, sessionIndex, closeCallback);
  }

  /**
   * Realizar uma alteração nos dados do formulário, removendo objetos e substituindo somente pelos IDs
   * @param item Formulário
   */
  /**
   * Trata objetos antes de salvar/enviar
   * Converte título personalizado para ID numérico (backend espera integer)
   * Mantém o título na interface, mas envia ID para o backend
   */
  /**
 * Trata objetos antes de salvar/enviar
 * Envia ID numérico no campo sessao e título personalizado em campo separado
 */
  objectTratament(item) {
    // Cria uma cópia para não modificar o original
    const itemCopy = { ...item };

    for (let field in itemCopy) {
      if (field === 'sessao' || field === 'tituloSessao') {
        continue;
      }
      if (itemCopy[field] instanceof Object) {
        if (Array.isArray(itemCopy[field])) {
          itemCopy[field] = itemCopy[field].map((value) => (value && value.id !== undefined && value.id !== null) ? value.id : value);
        } else {
          if (itemCopy[field] && itemCopy[field].id !== undefined && itemCopy[field].id !== null) {
            itemCopy[field] = itemCopy[field].id;
          }
        }
      }
    }

    // Trata o campo sessao especificamente - SEMPRE converte para ID numérico
    if (itemCopy.sessao) {
      let sessionId;
      let sessionTitle = '';

      if (typeof itemCopy.sessao === 'string') {
        // Se sessao é uma string (título), converte para ID numérico
        sessionId = this.getSessionIdFromTitle(itemCopy.sessao);
        sessionTitle = this.getCustomTitleFromSessionTitle(itemCopy.sessao);
      } else if (typeof itemCopy.sessao === 'object' && itemCopy.sessao.tituloSessao) {
        // Se sessao é um objeto vindo do backend, usa o ID
        sessionId = itemCopy.sessao.codigoSessao || itemCopy.sessao.id;
        sessionTitle = itemCopy.sessao.tituloSessao;
      } else if (typeof itemCopy.sessao === 'number') {
        // Se já é um número (ID), busca o título personalizado
        sessionId = itemCopy.sessao;
        sessionTitle = this.getCustomTitleFromSessionId(sessionId);
      } else {
        // Fallback para ID 1 se não conseguir determinar
        sessionId = 1;
      }

      // IMPORTANTE: Campo sessao sempre recebe ID numérico (integer)
      itemCopy.sessao = sessionId;

      // OPCIONAL: Envia título personalizado em campo separado (se o backend suportar)
      if (sessionTitle && sessionTitle.trim() !== '') {
        itemCopy.tituloSessao = sessionTitle;
      }

    }

    return itemCopy;
  }
  /**
   * Extrai o título personalizado de uma string no formato "Sessão X - Título"
   */
  private getCustomTitleFromSessionTitle(sessionTitle: string): string {
    if (!sessionTitle) return '';

    // Verifica se segue o padrão "Sessão X - Título"
    const patternMatch = sessionTitle.match(/^Sessão (\d+)(?:\s*-\s*(.+))?$/);
    if (patternMatch && patternMatch[2]) {
      return patternMatch[2]; // Retorna apenas o título personalizado
    }

    // Se não segue o padrão, retorna o título completo
    return sessionTitle;
  }

async createSubFormOffline(
    JSONDictionary: IPageStructure,
    item: FormGroup,
    sessionIndex?: number,
    closeCallback?: () => void
  ) {
    // 1. Proteção contra cliques múltiplos
    if (this.creationAlreadyHandled) {
      if (closeCallback) closeCallback();
      return;
    }
    this.creationAlreadyHandled = true;

    // Validação
    if (!item || typeof item !== 'object' || !('invalid' in item)) {
      this.matSnackBar.open('Formulário inválido!', 'Fechar', { duration: 2000 });
      this.creationAlreadyHandled = false;
      return;
    }

    if (item.invalid) {
      item.markAllAsTouched();
      this.matSnackBar.open('Erro ao criar item!', 'Fechar', { duration: 2000 });
      this.creationAlreadyHandled = false;
      return;
    }

    const itemValue = item && item.value ? this.cleanSessionField(item.value) : {};

    try {
      // 2. ATUALIZAÇÃO DOS ARRAYS (DADOS)
      if (!this.hasWithSession || this.sessions.length === 0) {
        // MUDANÇA: Spread operator para forçar nova referência de memória na lista simples
        this.itemsDisplayed = [...this.itemsDisplayed, itemValue];
      } else {
        // Lógica de Sessões
        let targetIndex = -1;
        if (sessionIndex !== undefined && sessionIndex >= 0 && sessionIndex < this.sessions.length) {
          targetIndex = sessionIndex;
        } else if (this.currentSessionIndex >= 0 && this.currentSessionIndex < this.sessions.length) {
          targetIndex = this.currentSessionIndex;
        }

        if (targetIndex >= 0) {
          const sessionTitle = this.getSessionTitle(targetIndex);
          const itemWithSession = { ...itemValue, sessao: sessionTitle };
          this.sessions[targetIndex].push(itemWithSession);
        }
        
        // Reconstrói o itemsDisplayed baseado nas sessões atualizadas
        this.updateItemsDisplayedFromAllSessions();
      }
    } catch (error) {
      console.error('Erro ao criar item:', error);
      this.matSnackBar.open('Erro ao processar item!', 'Fechar', { duration: 2000 });
      this.creationAlreadyHandled = false;
      return;
    }

    // 3. RECRIAR A LISTA VISUAL NA TELA
    let { itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm } = this.getAttributesToSubForm(JSONDictionary);
    this.createItemsOnList(this.itemsDisplayed, itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm);

    // 4. ATUALIZAR O FORM CONTROL (INPUT VALUE)
    // Tratamento final do objeto antes de salvar no form
    let valueToInput = { ...itemValue };
    
    // Lógica para garantir o ID correto da sessão no valueToInput
    if (this.hasWithSession && this.sessions.length > 0) {
      const targetSessionIndex = sessionIndex !== undefined ? sessionIndex : this.currentSessionIndex;
      if (targetSessionIndex >= 0) {
        const sessionTitle = this.getSessionTitle(targetSessionIndex);
        const sessionObj = this.sessionObjects.find(s => s.tituloSessao === sessionTitle);
        // Se achou objeto de sessão usa o ID, senão usa indice + 1
        valueToInput.sessao = (sessionObj && sessionObj.id) ? sessionObj.id : targetSessionIndex + 1;
      }
    }

    valueToInput = this.objectTratament(valueToInput);

    // Pega valor atual e adiciona o novo
    const currentValue = this.inputValue.value || [];
    const newValue = [...currentValue, valueToInput];

    // ATRIBUIÇÃO E VALIDAÇÃO FORÇADA
    console.log('[DEBUG] Atualizando inputValue com:', newValue);
    this.inputValue.setValue(newValue);
    this.inputValue.markAsDirty();
    this.inputValue.updateValueAndValidity(); // <--- Importante para propagar a mudança

    // 5. O PULO DO GATO: FORÇAR O ANGULAR A PINTAR A TELA
    this.cdr.detectChanges(); 

    // 6. DESTRAVA E FECHA
    this.creationAlreadyHandled = false;

    if (closeCallback) {
      closeCallback(); // Chama o callback que tem o setTimeout
    } else {
      this.matDialog.getDialogById(this.dataToCreatePage.attributes[this.index].name)?.close();
    }
  }

  deleteSubForm(item: any) {
    let confirmation = confirm("Deseja realmente deletar os itens selecionados?");
    if (!confirmation) return;
    this.selectedItems = []; //Para o botão de deletar não ficar ativo
    console.log(item)
    let nameClass = this.dataToCreatePage.attributes[this.index].className;
    nameClass = nameClass.charAt(0).toLowerCase() + nameClass.slice(1);

    let jsonPath = environment.jsonPath + nameClass + ".json";

    this.formGeneratorService.getJSONFromDicionario(jsonPath).pipe(takeUntil(this.ngUnsubscribe)).subscribe((JSONDictionary: IPageStructure) => {
      this.subClassJSONDictionary = JSONDictionary;

      if (item.id != null && item.id != undefined) {
        this.deleteSubFormOnApi(JSONDictionary, item);
      } else {
        this.deleteSubFormOffline(JSONDictionary, item);
      }
    });
  }

  deleteSubFormOffline(JSONDictionary: IPageStructure, item: any) {
    // 🧹 1. Remove da listagem visual (HTML)
    this.itemsDisplayed = this.itemsDisplayed.filter((element) =>
      element?.id ? element.id !== item.id : element !== item
    );

    // 🧩 2. Atualiza o inputValue (valor real do formulário)
    let currentValue = (this.inputValue.value as any[]) || [];

    // Remove também com base no id ou referência (caso o item ainda não tenha id)
    const updatedValue = currentValue.filter((i) =>
      i?.id ? i.id !== item.id : i !== item
    );

    // Seta o novo valor no form control
    this.inputValue.setValue(updatedValue);

    // 🚫 3. Caso existam coleções auxiliares (como groupedItems, subitens, etc.), limpe também
    if (this.groupedItems && item.sessao && this.groupedItems[item.sessao]) {
      this.groupedItems[item.sessao] = this.groupedItems[item.sessao].filter(
        (i) => (i?.id ? i.id !== item.id : i !== item)
      );
    }

    // 🧠 4. Atualiza novamente a lista que aparece na tela (mantém coerência)
    const {
      itemDisplayedOnSubFormType,
      objectDisplayedValueOnSubForm,
      attributesOnSubForm,
    } = this.getAttributesToSubForm(JSONDictionary);

    this.createItemsOnList(
      this.itemsDisplayed,
      itemDisplayedOnSubFormType,
      objectDisplayedValueOnSubForm,
      attributesOnSubForm
    );

    // ✅ 5. Feedback ao usuário
    this.matSnackBar.open('Item deletado com sucesso!', 'Fechar', {
      duration: 2000,
    });
  }


  deleteSubFormOnApi(JSONDictionary: IPageStructure, item: any) {
    // Evita dupla deleção
    if (!item?.id) {
      this.deleteSubFormOffline(JSONDictionary, item);
      return;
    }

    this.http.delete(`${environment.backendUrl}/${JSONDictionary.config.apiUrl}/${item.id}`)
      .pipe(takeUntil(this.ngUnsubscribe))
      .subscribe({
        next: () => {
          // 🔒 Evita apagar duas vezes
          const aindaExiste = this.itemsDisplayed.find(i => i.id === item.id);
          if (aindaExiste) {
            this.deleteSubFormOffline(JSONDictionary, item);
          }

          this.matSnackBar.open('Item deletado com sucesso!', 'Fechar', { duration: 2000 });
        },
        error: (err) => {
          console.error('Erro ao deletar no backend:', err);
          this.matSnackBar.open('Erro ao deletar item!', 'Fechar', { duration: 2000 });
        }
      });
  }

  deleteSubItem(subItem: any, item: any) {
    let confirmation = confirm("Deseja realmente deletar os itens selecionados?");
    if (!confirmation) return;

    this.selectedItems = []; //Para o botão de deletar não ficar ativo

    let nameClass = this.tableComposite[0].className;
    nameClass = nameClass.charAt(0).toLowerCase() + nameClass.slice(1);

    let jsonPath = environment.jsonPath + nameClass + ".json";

    this.formGeneratorService.getJSONFromDicionario(jsonPath)
      .pipe(takeUntil(this.ngUnsubscribe))
      .subscribe((JSONDictionary: IPageStructure) => {
        this.subClassJSONDictionary = JSONDictionary;

        if (subItem.id != null && subItem.id != undefined) {
          this.deleteSubItemOnApi(JSONDictionary, item, subItem);
        } else {
          this.deleteSubItemOffline(JSONDictionary, item, subItem);
        }
      });
  }

  deleteSubItemOffline(JSONDictionary: IPageStructure, item: any, subItem: any) {
    if (!item?.subitens) return;

    // 1️⃣ Remove da listagem visual
    item.subitens = item.subitens.filter((s: any) =>
      s?.id ? s.id !== subItem.id : s !== subItem
    );

    // 2️⃣ Atualiza inputValue
    let currentValue = (this.inputValue.value as any[]) || [];
    currentValue = currentValue.map((i) => {
      if (i.id === item.id) return { ...i, subitens: item.subitens };
      return i;
    });
    this.inputValue.setValue(currentValue);

    // 3️⃣ Atualiza o resourceForm (campo "item")
    if (Array.isArray(this.resourceForm.value['item'])) {
      const newItems = this.resourceForm.value['item'].filter((i: any) =>
        i !== subItem.id && i.id !== subItem.id
      );

      this.resourceForm.patchValue({ item: newItems });
      console.log("Novo resourceForm.item:", this.resourceForm.value['item']);
    }

    // 4️⃣ Atualiza visualmente
    const { itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm } =
      this.getAttributesToSubForm(JSONDictionary);
    if (this.createItemsOnList && typeof this.createItemsOnList === 'function') {
      this.createItemsOnList(this.itemsDisplayed, itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm);
    }

    // 5️⃣ Feedback
    this.matSnackBar.open('Subitem deletado com sucesso!', 'Fechar', { duration: 2000 });
  }

  deleteSubItemOnApi(JSONDictionary: IPageStructure, item: any, subItem: any) {
    if (!subItem?.id) {
      this.deleteSubItemOffline(JSONDictionary, item, subItem);
      return;
    }

    this.http
      .delete(`${environment.backendUrl}/${JSONDictionary.config.apiUrl}/${subItem.id}`)
      .pipe(takeUntil(this.ngUnsubscribe))
      .subscribe({
        next: () => {
          const aindaExiste = item.subitens?.find((i: any) => i.id === subItem.id);
          if (aindaExiste) {
            this.deleteSubItemOffline(JSONDictionary, item, subItem);
          }
          this.matSnackBar.open('Subitem deletado com sucesso!', 'Fechar', { duration: 2000 });
        },
        error: (err) => {
          console.error('Erro ao deletar no backend:', err);
          this.matSnackBar.open('Erro ao deletar subitem!', 'Fechar', { duration: 2000 });
        },
      });
  }




  private getAttributesToSubForm(JSONDictionary: IPageStructure) {
    let itemDisplayedOnSubFormType = [];
    let objectDisplayedValueOnSubForm = [];
    let attributesOnSubForm = [];

    // Filtrar atributos com withSession se necessário
    let attributesToProcess = JSONDictionary.attributes;

    // Se houver atributos do tipo subform com withSession no dataToCreatePage, filtrar apenas eles
    if (this.dataToCreatePage?.attributes) {
      const subformAttributesWithSession = this.dataToCreatePage.attributes
        .filter(attr => attr.type === 'subform' && attr.withSession === true);

      if (subformAttributesWithSession.length > 0) {
        this.showXlsxUpload = subformAttributesWithSession[0].showXlsxUpload || false;
        // Aqui você pode aplicar alguma lógica específica se necessário
      }
    }

    attributesToProcess.forEach((element) => {
      itemDisplayedOnSubFormType.push(element.type);
      objectDisplayedValueOnSubForm.push(element.fieldDisplayedInLabel);
      attributesOnSubForm.push(element);
    });

    return { itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm };
  }

  //TODO: quando o subform é chamado pelo foreign key ao criar um novo item, ele não pega a currentAction
  private setCurrentAction() {
    if (this.activatedRoute.snapshot.url[0].path == "new")
      this.currentAction = "new"
    else {
      this.currentAction = "edit";
      this.displayDataOnEdit();
    }
  }

  private async displayDataOnEdit() {
    this.inputValue.valueChanges.pipe(take(1), takeUntil(this.ngUnsubscribe)).subscribe(async (data) => {
      console.log('[DEBUG] Dados iniciais recebidos para edição:', data);
      const apiUrl = environment.backendUrl + '/' + this.apiUrl;

      this.getItensFromApiOnEdit(data, apiUrl).subscribe(async (items) => {
        console.log('[DEBUG] Itens recebidos do backend:', items);

        // Para cada item, busca os itens filtrados e espera todos retornarem
        const itensFiltradosArray = await Promise.all(
          items.map(item => this.findItensInSessions(item.id))
        );

        const cleanedItems = items.map(item => this.cleanSessionField(item));
        this.itemsDisplayed = cleanedItems;

        // Agora sim, atualiza os subitens filtrados
        itensFiltradosArray.forEach((subitens, idx) => {
          if (this.itemsDisplayed[idx]) {
            this.itemsDisplayed[idx].subitens = subitens.map(si => this.objectTratament(si));
          }
        });

        // Preserva títulos personalizados
        if (this.hasWithSession && items.length > 0) {
          this.preserveCustomTitles(items);
        }


        let nameClass = this.dataToCreatePage.attributes[this.index].className;
        nameClass = nameClass.charAt(0).toLowerCase() + nameClass.slice(1);
        let jsonPath = environment.jsonPath + nameClass + ".json";

        this.formGeneratorService.getJSONFromDicionario(jsonPath).pipe(takeUntil(this.ngUnsubscribe))
          .subscribe((JSONDictionary: IPageStructure) => {
            this.subClassJSONDictionary = JSONDictionary;
            const { itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm } =
              this.getAttributesToSubForm(JSONDictionary);
            this.createItemsOnList(this.itemsDisplayed, itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm);
            this.eventSelectedValues.emit(data);
          });
      });
    });
  }




  // Modifica findItensInSessions para retornar Promise
  findItensInSessions(itemId: any): Promise<any[]> {
    const apiUrl = environment.backendUrl + '/' + this.tableComposite[0].apiUrl;
    const componentPai = this.className.charAt(0).toLowerCase() + this.className.slice(1);

    return this.http.get(apiUrl).pipe(
      take(1),
      map((data: any[]) => data.filter(i => i[componentPai].id === itemId))
    ).toPromise();
  }


  /**
   * Extrai e organiza os títulos das sessões dos itens recebidos do backend
   */
  private extractAndOrganizeSessionTitles(items: any[]) {
    const sessionTitlesMap = new Map<number, string>();

    items.forEach(item => {
      if (item.sessao && typeof item.sessao === 'object' && item.sessao.tituloSessao) {
        const sessionId = item.sessao.codigoSessao || item.sessao.id;
        const sessionTitle = item.sessao.tituloSessao;

        if (sessionId && sessionTitle) {
          sessionTitlesMap.set(sessionId, sessionTitle);
        }
      }
    });

    // Organiza os títulos no array baseado nos IDs das sessões
    // NUNCA sobrescreve títulos personalizados existentes
    sessionTitlesMap.forEach((title, sessionId) => {
      const sessionIndex = sessionId - 1; // Assumindo que ID começa em 1
      if (sessionIndex >= 0) {
        // Garante que o array tenha o tamanho necessário
        while (this.sessionTitles.length <= sessionIndex) {
          this.sessionTitles.push('');
        }

        // NUNCA sobrescreve um título personalizado existente
        if (!this.sessionTitles[sessionIndex] || this.sessionTitles[sessionIndex].trim() === '') {
          this.sessionTitles[sessionIndex] = title;
          console.log(`[DEBUG] Título da sessão ${sessionIndex} definido como: "${title}"`);
        } else {
          console.log(`[DEBUG] Título personalizado mantido para sessão ${sessionIndex}: "${this.sessionTitles[sessionIndex]}"`);
        }
      }
    });

    console.log('[DEBUG] Títulos das sessões organizados:', this.sessionTitles);
  }

  /**
   * Preserva títulos personalizados ao processar novos dados
   * Deve ser chamado antes de qualquer processamento de dados vindos do backend
   */
  private preserveCustomTitles(newData: any[]): void {
    if (!newData || !this.hasWithSession || this.sessionTitles.length === 0) {
      return;
    }

    console.log('[DEBUG] Preservando títulos personalizados existentes...');

    // Cria um backup dos títulos personalizados
    const customTitlesBackup = [...this.sessionTitles];

    // Processa os novos dados
    this.extractAndOrganizeSessionTitles(newData);

    // Restaura os títulos personalizados onde existirem
    customTitlesBackup.forEach((customTitle, index) => {
      if (customTitle && customTitle.trim() !== '') {
        this.sessionTitles[index] = customTitle;
        console.log(`[DEBUG] Título personalizado restaurado para sessão ${index}: "${customTitle}"`);
      }
    });
  }

  private getVisibleList() {
    let visibleList = [];
    this.subClassJSONDictionary.attributes.forEach((element) => {
      visibleList.push(element.visibleList);
    });
    return visibleList;
  }

  private getItensFromApiOnEdit(data: any[], apiUrl: string): Observable<any[]> {
    const requests = data.map((element) => {
      return this.http.get(apiUrl + '/' + element.id).pipe(take(1));
    });
    return forkJoin(requests);
  }

  /**
   * Método de debug para verificar estado das sessões
   */
  debugSessionState() {
    console.log('=== DEBUG SESSION STATE ===');
    console.log('hasWithSession:', this.hasWithSession);
    console.log('sessions:', this.sessions);
    console.log('sessionTitles:', this.sessionTitles);
    console.log('currentSessionIndex:', this.currentSessionIndex);
    console.log('itemsDisplayed:', this.itemsDisplayed);
    console.log('inputValue:', this.inputValue.value);

    // Validação simples dos títulos
    for (let i = 0; i < this.sessions.length; i++) {
      const title = this.sessionTitles[i];
      console.log(`Sessão ${i}: título = "${title}"`);

      if (!title || title.trim() === '') {
        console.warn(`AVISO: Título da sessão ${i} está vazio ou inválido`);
      }
    }

    console.log('=== END DEBUG ===');
  }

  /**
   * Limpa objetos de sessão, convertendo para título ou ID conforme necessário
   * NUNCA sobrescreve títulos personalizados digitados pelo usuário
   */
  private cleanSessionField(item: any): any {
    if (!item.sessao) {
      return item;
    }

    const cleanedItem = { ...item };

    if (typeof cleanedItem.sessao === 'object') {
      if (cleanedItem.sessao.tituloSessao) {
        const sessionId = cleanedItem.sessao.codigoSessao || cleanedItem.sessao.id;
        const sessionTitle = cleanedItem.sessao.tituloSessao;

        console.log(`[DEBUG] cleanSessionField - Extraindo título: "${sessionTitle}" e ID: ${sessionId}`);

        // Se estamos usando sessões, usar o título; senão usar o ID
        cleanedItem.sessao = this.hasWithSession ? sessionTitle : sessionId;

        // IMPORTANTE: Apenas atualiza o título se não houver um título personalizado
        if (this.hasWithSession && sessionId && sessionTitle) {
          const sessionIndex = sessionId - 1; // Assumindo que ID começa em 1
          if (sessionIndex >= 0) {
            // Garante que o array tenha o tamanho necessário
            while (this.sessionTitles.length <= sessionIndex) {
              this.sessionTitles.push('');
            }
            // NUNCA sobrescreve um título personalizado existente
            if (!this.sessionTitles[sessionIndex] || this.sessionTitles[sessionIndex].trim() === '') {
              this.sessionTitles[sessionIndex] = sessionTitle;
              console.log(`[DEBUG] Título da sessão ${sessionIndex} definido como: "${sessionTitle}"`);
            } else {
              console.log(`[DEBUG] Título personalizado mantido para sessão ${sessionIndex}: "${this.sessionTitles[sessionIndex]}"`);
            }
          }
        }
      } else {
        // Se o objeto não tem título, usar o ID
        const sessionId = cleanedItem.sessao.codigoSessao || cleanedItem.sessao.id || 1;
        cleanedItem.sessao = sessionId;
      }
    }

    return cleanedItem;
  }

  /**
   * Atualiza a visualização após mudanças nas sessões
   */
  updateItemsDisplayedFromAllSessions() {
    if (!this.hasWithSession || this.sessions.length === 0) {
      return;
    }

    // Coleta todos os itens de todas as sessões apenas para manter o itemsDisplayed atualizado
    this.itemsDisplayed = [];
    for (let sessionIndex = 0; sessionIndex < this.sessions.length; sessionIndex++) {
      // Usa o título personalizado se disponível, senão usa o padrão
      const sessionTitle = this.sessionTitles[sessionIndex] || `Sessão ${sessionIndex + 1}`;
      const sessionItems = this.sessions[sessionIndex].map(item => ({
        ...item,
        sessao: sessionTitle
      }));
      this.itemsDisplayed = this.itemsDisplayed.concat(sessionItems);
    }

    console.log('ItemsDisplayed atualizado com todos os itens das sessões:', this.itemsDisplayed);

    // Atualiza o inputValue com os itens corretos
    this.updateInputValue();

    // Recria a visualização por sessão
    if (this.subClassJSONDictionary) {
      const { itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm } = this.getAttributesToSubForm(this.subClassJSONDictionary);
      this.createItemsOnList(this.itemsDisplayed, itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm);
    }
  }

  /**
   * Atualiza o inputValue baseado em todos os itens de todas as sessões
   */
  updateInputValue() {
    let allItems = [];
    if (this.hasWithSession && this.sessions.length > 0) {
      // Coleta todos os itens de todas as sessões com informação da sessão
      for (let sessionIndex = 0; sessionIndex < this.sessions.length; sessionIndex++) {
        const sessionTitle = this.sessionTitles[sessionIndex] || `Sessão ${sessionIndex + 1}`;
        const sessionItems = this.sessions[sessionIndex].map(item => ({
          ...item,
          sessao: sessionTitle
        }));
        allItems = allItems.concat(sessionItems);
      }

    } else {
      allItems = [...this.itemsDisplayed];
    }

    // Trata os objetos e atualiza o inputValue
    const treatedItems = allItems.map(item => this.objectTratament({ ...item }));
    this.inputValue.setValue(treatedItems);
  }

  /**
   * Obtém o texto de display para um item
   */
  getItemDisplayText(item: any): string {
    // Tenta usar os campos de display configurados
    if (this.objectDisplayedValue && this.objectDisplayedValue.length > 0) {
      const displayValues = this.objectDisplayedValue.map(field => item[field]).filter(val => val !== undefined && val !== null);
      if (displayValues.length > 0) {
        return displayValues.join(' - ');
      }
    }

    // Fallback para propriedades comuns
    if (item.name) return item.name;
    if (item.nome) return item.nome;
    if (item.title) return item.title;
    if (item.titulo) return item.titulo;
    if (item.description) return item.description;
    if (item.descricao) return item.descricao;

    // Último recurso: mostrar ID ou índice
    return item.id ? `Item ${item.id}` : 'Item';
  }



  /**
   * Cria um novo item especificamente em uma sessão
   */
  createItemInSession(sessionIndex: number) {
    console.log('Criando item na sessão:', sessionIndex);
    this.openFormOnDialog(sessionIndex);
  }

  /**
   * Salva o título personalizado no backend se necessário
   * Envia tanto o ID da sessão quanto o título personalizado
   */
  private saveCustomTitleToBackend(sessionIndex: number, customTitle: string): void {
    if (!customTitle || customTitle.trim() === '') {
      return;
    }

    const sessionId = sessionIndex + 1;
    console.log(`[DEBUG] Salvando título personalizado "${customTitle}" para sessão ID ${sessionId}`);
  }

  /**
   * Recupera o título personalizado baseado no ID da sessão
   */
  private getCustomTitleFromSessionId(sessionId: number): string {
    const sessionIndex = sessionId - 1; // Converte ID para índice

    if (sessionIndex >= 0 && sessionIndex < this.sessionTitles.length) {
      const customTitle = this.sessionTitles[sessionIndex];
      if (customTitle && customTitle.trim() !== '') {
        return customTitle; // Retorna apenas o título personalizado
      }
    }
    return '';
  }

}