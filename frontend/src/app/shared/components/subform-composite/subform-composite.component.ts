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
 
  @Input() itemsDisplayed: any[] = [];
  @Input() columnsQuantity: number = 1;
  @Input() displayedfieldsName: string[] | null;
  @Input() fieldsType: string[];
  @Input() objectDisplayedValue: string[]
  @Input() userConfig: any;
  @Input() isSelectable: boolean = true;
  @Input() selectedItemsLimit: number | null = null;
  @Input() index: number;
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
  @Input() className!: string;
  @Input() isAbleToCreate: boolean = true;
  @Input() isAbleToEdit: boolean = true;
  @Input() isAbleToDelete: boolean = true;

  @Input() sessionTable: any;
  @Input() showXlsxUpload: boolean = false;
  showForm: boolean = true;
  @Input() tableComposite: any[] = [];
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
   * Estado do checkBox que seleciona todos os itens da lista.
   */
  selectAllCheckBox: boolean = false;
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

  isLoading: boolean = true;

  subClassJSONDictionary: IPageStructure;

  @ViewChild('placeToRender', { read: ViewContainerRef }) target!: ViewContainerRef;

  id: string; 
  protected router: Router;
  private http: HttpClient;
  private translocoService: TranslocoService;
  private matDialog: MatDialog;
  protected activatedRoute: ActivatedRoute;
  currentAction: string;
  protected formBuilder: FormBuilder;
  createdSubClass: any[] = [];
  resourceForm: any;
  public inputValue: FormControl<object[]> = new FormControl<object[]>([]);
  private isOnline: boolean;


  constructor(
    protected injector: Injector,
    private formGeneratorService: FormGeneratorService,
    private resolver: ComponentFactoryResolver,
    private matSnackBar: MatSnackBar,
    @Optional() @Inject(MAT_DIALOG_DATA) public dialogInjectorData: IDefaultListComponentDialogConfig,
    private onlineOfflineService: OnlineOfflineService,
    @Optional() private matDialogComponentRef: MatDialogRef<DefaultListComponent>,
    private excelUploadService: ExcelUploadService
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

  ngAfterViewInit(): void {
    this.isLoading = false;
    this.resourceForm = new FormGroup({});

    this.setCurrentAction();

    if (this.sessionTable != null && this.sessionTable != undefined) {
      this.showForm = false;
    }

    // Se já houver valores no inputValue, dispara displayDataOnEdit()
    if (this.inputValue.value?.length > 0 && this.itemsDisplayed.length === 0) {
      this.displayDataOnEdit();
    }

    // 👇 Espera o inputValue ser preenchido (por exemplo, após o form pai carregar)
    this.inputValue.valueChanges.pipe(takeUntil(this.ngUnsubscribe)).subscribe((val) => {
      if (this.currentAction === 'edit' && val && val.length > 0 && this.itemsDisplayed.length === 0) {
        this.displayDataOnEdit();
      }
    });
  }
               
  onXlsxSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      // Injeta o serviço se ainda não foi injetado
      if (!this.excelUploadService) {
        this.excelUploadService = this.injector.get(ExcelUploadService);
      }
      this.excelUploadService.uploadExcel(file, this.className).subscribe({
        next: (res) => {
          // Se o backend retornou um array de contatos, armazene e exiba
          if (Array.isArray(res)) {
            // Carrega o JSON de estrutura antes de adicionar os itens
            let nameClass = this.dataToCreatePage.attributes[this.index].className;
            nameClass = nameClass.charAt(0).toLowerCase() + nameClass.slice(1);
            let jsonPath = environment.jsonPath + nameClass + ".json";

            this.formGeneratorService.getJSONFromDicionario(jsonPath)
              .pipe(takeUntil(this.ngUnsubscribe))
              .subscribe((JSONDictionary: any) => {
                this.subClassJSONDictionary = JSONDictionary;
                this.addImportedItemsFromExcel(JSONDictionary, res);
              });
            this.matSnackBar.open('Contatos importados! Reveja antes de salvar.', 'Fechar', { duration: 3000 });
          } else {
            this.matSnackBar.open('Upload realizado, mas nenhum contato foi importado.', 'Fechar', { duration: 3000 });
          }
        },
        error: (err) => {
          this.matSnackBar.open('Erro ao importar contatos!', 'Fechar', { duration: 3000 });
        }
      });
    }
  }

  private addImportedItemsFromExcel(JSONDictionary: IPageStructure, importedItems: any[]) {
    console.log('[DEBUG] Itens importados do Excel:', importedItems);
    console.log('[DEBUG] JSON do subform para estrutura:', JSONDictionary);
    importedItems.forEach((item) => {
      // Trata o objeto (remove objetos aninhados, pega só IDs, etc)
      const treatedItem = this.objectTratament({ ...item });

      // Adiciona o item à lista exibida
      this.itemsDisplayed.push(treatedItem);

      // Atualiza o FormControl com os novos valores
      const currentValue = this.inputValue.value || [];
      this.inputValue.setValue([...currentValue, treatedItem]);
    });
    console.log('[DEBUG] Itens tratados:', this.itemsDisplayed);
    console.log('[DEBUG] Valor do input atualizado:', this.subClassJSONDictionary)
    // Recria os cards na tela
    const { itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm } =
      this.getAttributesToSubForm(this.subClassJSONDictionary);
    this.createItemsOnList(this.itemsDisplayed, itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm);

    // Feedback visual
    this.matSnackBar.open('Itens importados com sucesso!', 'Fechar', { duration: 3000 });
  }

  onAddItem(index: any) {
      let nameClass = this.tableComposite[0].className;
      nameClass = nameClass.charAt(0).toLowerCase() + nameClass.slice(1);

      let jsonPath = environment.jsonPath + nameClass + ".json";
      this.id = Math.random().toString(36).substring(2, 15);

      this.formGeneratorService.getJSONFromDicionario(jsonPath).pipe(takeUntil(this.ngUnsubscribe)).subscribe((JSONDictionary: any) => {

        this.subClassJSONDictionary = JSONDictionary;
        console.log("contexto", this.id)
        const dialogRef = this.matDialog.open(FormSpaceBuildComponent, {
          id: this.id,
          maxHeight: '95vh',
          width: '80vw',
          data: {
            className: this.className,
            dataToCreatePage: JSONDictionary,
            currentFormAction: 'new',
            submitFormFunction: (json: any, item: any) => {
              this.submitFormTableComposite(json, item, index);
            },
            formBuilder: this.resourceForm,
            deleteFormFunction: (item: any) => {
              this.itemsDisplayed = this.itemsDisplayed.filter((element) => element.id != item.id);
              this.inputValue.setValue(this.itemsDisplayed);
            },
            returnFormFunction: () => {
              dialogRef.close();
            }
          }
        })
      });
  }

  /**
   * Função que irá instanciar os components Card na tela, com os dados dos itens.
   * @param itemsDisplayed Array com os itens que serão apresentados. @example [{"name":"Marie", "age":22}, {"name":"Josef", "age":32}]
   */
  createItemsOnList(itemsDisplayed: any[], itemDisplayedOnSubFormType: string[], objectDisplayedValue: string[], attributesOnSubForm: any[] = []) {
    this.componentsCreatedList = [];
    this.target.clear();

    for (let index = 0; index < itemsDisplayed.length; index++) {

      let componentCreated;
      componentCreated = this.target.createComponent(SelectableCardComponent).instance;
      console.log(componentCreated)

      this.componentsCreatedList.push(componentCreated);

      componentCreated.columnsQuantity = this.columnsQuantity;
      componentCreated.userConfig = this.userConfig;
      componentCreated.itemDisplayed = itemsDisplayed[index];

      componentCreated.displayedfieldsName = objectDisplayedValue;
      componentCreated.fieldsType = this.fieldsType;
      componentCreated.objectDisplayedValue = objectDisplayedValue;
      componentCreated.attributes = attributesOnSubForm;
      componentCreated.classFather = this.className;
      componentCreated.isSubForm = true;
      componentCreated.visibleList = this.getVisibleList();

      componentCreated.className = this.className;

      componentCreated.isEditable = this.isAbleToEdit;
      componentCreated.eventClickToEdit.pipe(takeUntil(this.ngUnsubscribe)).subscribe((data) => { this.handleEdit(data) });
      this.selectItem(componentCreated);

    }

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

  handleEdit(item: any) {
    // Pega a url atual (rota atual)
    const currentUrl = this.router.url;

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

    this.formGeneratorService.getJSONFromDicionario(jsonPath).pipe(takeUntil(this.ngUnsubscribe)).subscribe((JSONDictionary: any) => {
      this.subClassJSONDictionary = JSONDictionary;

      const dialogRef = this.matDialog.open(FormSpaceBuildComponent, {
        id: this.dataToCreatePage.attributes[this.index].name,
        maxHeight: '95vh',
        width: '80vw',
        data: {
          dataToCreatePage: JSONDictionary,
          currentFormAction: 'edit',
          submitFormFunction: this.submitEditForm.bind(this),
          itemToEdit: item,
          deleteFormFunction: (item: any) => {
            this.itemsDisplayed = this.itemsDisplayed.filter((element) => element.id != item.id);
          },
          returnFormFunction: () => {
            dialogRef.close();
          },
        }
      });

      const instance = dialogRef.componentInstance as FormSpaceBuildComponent;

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

  submitEditForm(JSONDictionary: IPageStructure, item: FormGroup, itemEdited: any) {
    if (itemEdited == null) return;

    if (item.invalid) {
      item.markAllAsTouched();
      this.matSnackBar.open('Erro ao editar item!', 'Fechar', {
        duration: 2000,
      });
      return
    }
    this.editSubFormOffline(JSONDictionary, item, itemEdited.value);
  }

  editSubFormOffline(JSONDictionary: IPageStructure, item: any, itemEdited: any) {
    this.itemsDisplayed = this.itemsDisplayed.map((element) => {
      if (element === item) {
        return { ...element, ...itemEdited };
      }
      return element;
    });

    let valueToInput = this.objectTratament({ ...itemEdited });

    let currentValue = this.inputValue.value as any[] || [];
    const updatedValue = currentValue.map(i => i === item ? valueToInput : i);
    this.inputValue.setValue(updatedValue);

    let { itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm } = this.getAttributesToSubForm(JSONDictionary);
    this.createItemsOnList(this.itemsDisplayed, itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm);

    console.log("currentValue subform", this.inputValue.value);

    this.matDialog.getDialogById(this.dataToCreatePage.attributes[this.index].name).close();
  }


  /**
   * Abre o formulário em popUp/dialog tanto para criação.
   */
  openFormOnDialog() {
    let nameClass = this.dataToCreatePage.attributes[this.index].className;
    nameClass = nameClass.charAt(0).toLowerCase() + nameClass.slice(1);

    let jsonPath = environment.jsonPath + nameClass + ".json";
    this.id = Math.random().toString(36).substring(2, 15);

    this.formGeneratorService.getJSONFromDicionario(jsonPath).pipe(takeUntil(this.ngUnsubscribe)).subscribe((JSONDictionary: any) => {

      this.subClassJSONDictionary = JSONDictionary;
      console.log("contexto", this.submitForm)
      const dialogRef = this.matDialog.open(FormSpaceBuildComponent, {
        id: this.id,
        maxHeight: '95vh', // Altura máxima de 90% da tela
        width: '80vw',      // Largura de 80% da tela
        data: {
          className: this.className,
          dataToCreatePage: JSONDictionary,
          currentFormAction: 'new',
          submitFormFunction: this.submitForm.bind(this),
          formBuilder: this.resourceForm,
          deleteFormFunction: (item: any) => {
            this.itemsDisplayed = this.itemsDisplayed.filter((element) => element.id != item.id);
            this.inputValue.setValue(this.itemsDisplayed);
          },
          returnFormFunction: () => {
            dialogRef.close();
          }
        }
      })
    });
  }

  submitForm(JSONDictionary: IPageStructure, item: FormGroup) {
    console.log("item no submit form", this.className);
    if (item == null) return;
    this.createSubFormOffline(JSONDictionary, item);
  }

  submitFormTableComposite(JSONDictionary: IPageStructure, item: FormGroup, index: any) {
    console.log("item no submit form", this.className);
    if (item == null) return;
    this.createSubFormCompositeOffline(JSONDictionary, item, index);
  }

  /**
   * Realizar uma alteração nos dados do formulário, removendo objetos e substituindo somente pelos IDs
   * @param item Formulário
   */
  objectTratament(item) {
    for (let field in item) {
      if (item[field] instanceof Object) {
        if (item[field] instanceof Array) {
          item[field] = item[field].map((value) => value.id == undefined || value.id == null ? value : value.id);
        } else {
          if (item[field].id == undefined || item[field].id == null) {
            continue;
          }
          item[field] = item[field].id;
        }
      }
    }
    return item;
  }

  createSubFormOffline(JSONDictionary: IPageStructure, item: FormGroup) {
    if (item.invalid) {
      item.markAllAsTouched();
      this.matSnackBar.open('Erro ao criar item!', 'Fechar', {
        duration: 2000,
      });
      return
    }

    item = item.value;

    this.itemsDisplayed.push(item);
    try{
      let { itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm } = this.getAttributesToSubForm(JSONDictionary);
      this.createItemsOnList(this.itemsDisplayed, itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm);
      let valueToInput = this.objectTratament({ ...item });

      const currentValue = this.inputValue.value || [];
      this.inputValue.setValue([...currentValue, valueToInput]);
    }catch(error){
        console.error("Erro ao atualizar a lista visual, mas vou fechar o dialog mesmo assim:", error);
    }

    console.log("Tentando fechar dialog com ID:", this.id);

    const dialogRef = this.matDialog.getDialogById(this.id);
    
    if (dialogRef) {
        dialogRef.close();
        console.log("Dialog fechado com sucesso.");
    } else {
        console.warn("Não encontrei um dialog aberto com o ID:", this.id);
    }
  }

  createSubFormCompositeOffline(JSONDictionary: IPageStructure, item: FormGroup, index: any) {
    if (item.invalid) {
      item.markAllAsTouched();
      this.matSnackBar.open('Erro ao criar item!', 'Fechar', {
        duration: 2000,
      });
      return
    }

    item = item.value;
    console.log(this.itemsDisplayed)

    if (this.itemsDisplayed[index]) {
        if (!this.itemsDisplayed[index].subitens) {
            this.itemsDisplayed[index].subitens = [];
        }
        this.itemsDisplayed[index].subitens.push(item);
    } else {
        console.error("Erro: Índice não encontrado em itemsDisplayed", index);
        return;
    }
   try {
        let { itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm } = this.getAttributesToSubForm(JSONDictionary);
        
        this.createItemsOnList(this.itemsDisplayed, itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm);
        
        let valueToInput = this.objectTratament({ ...item });
        const currentValue = this.inputValue.value || [];
        this.inputValue.setValue([...currentValue, valueToInput]);

    } catch (error) {
        console.error("Erro ao atualizar a lista visual, mas vou fechar o dialog mesmo assim:", error);
    }

    
    const dialogRef = this.matDialog.getDialogById(this.id);
    
    if (dialogRef) {
        dialogRef.close();
    } else {
        console.warn("Não encontrei um dialog aberto com o ID:", this.id);
    }
  }


  deleteSubForm(items: any[]) {
    let confirmation = confirm("Deseja realmente deletar os itens selecionados?");
    if (!confirmation) return;
    this.selectedItems = []; //Para o botão de deletar não ficar ativo
    console.log(items)
    let nameClass = this.dataToCreatePage.attributes[this.index].className;
    nameClass = nameClass.charAt(0).toLowerCase() + nameClass.slice(1);

    let jsonPath = environment.jsonPath + nameClass + ".json";

    this.formGeneratorService.getJSONFromDicionario(jsonPath).pipe(takeUntil(this.ngUnsubscribe)).subscribe((JSONDictionary: IPageStructure) => {
      this.subClassJSONDictionary = JSONDictionary;

      items.forEach(item => {
        if (item.id != null) {
          this.deleteSubFormOnApi(JSONDictionary, item);
        } else {
          this.deleteSubFormOffline(JSONDictionary, item);
        }
      });
    });
  }

  deleteSubFormOffline(JSONDictionary: IPageStructure, item: any) {
    // Remove pelo ID ou por código/uid
    this.itemsDisplayed = this.itemsDisplayed.filter(el => {
      if (item.id != null) return el.id !== item.id;
      if (item.codigo != null) return el.codigo !== item.codigo;
      // fallback: comparação por JSON string
      return JSON.stringify(el) !== JSON.stringify(item);
    });

    // Atualiza inputValue de forma consistente
    let currentValue = (this.inputValue.value as any[]) || [];
    const updatedValue = currentValue.filter(i => {
      if (item.id != null) return i.id !== item.id;
      if (item.codigo != null) return i.codigo !== item.codigo;
      return JSON.stringify(i) !== JSON.stringify(item);
    });

    this.inputValue.setValue(updatedValue);

    // Atualiza exibição
    const { itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm } = this.getAttributesToSubForm(JSONDictionary);
    this.createItemsOnList(
      this.itemsDisplayed,
      itemDisplayedOnSubFormType,
      objectDisplayedValueOnSubForm,
      attributesOnSubForm
    );

    this.matSnackBar.open('Item deletado com sucesso!', 'Fechar', { duration: 2000 });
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

  private getAttributesToSubForm(JSONDictionary: IPageStructure) {
    let itemDisplayedOnSubFormType = [];
    let objectDisplayedValueOnSubForm = [];
    let attributesOnSubForm = [];

    JSONDictionary.attributes.forEach((element) => {
      itemDisplayedOnSubFormType.push(element.type);
      objectDisplayedValueOnSubForm.push(element.name);
      attributesOnSubForm.push(element);
    });

    return { itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm };
  }

  //TODO: quando o subform é chamado pelo foreign key ao criar um novo item, ele não pega a currentAction
  private setCurrentAction() {
    const url = this.activatedRoute.snapshot['_routerState'].url; // '/formularios/new'

    if (url.endsWith('/new')) {
      this.currentAction = 'new';
    } else {
      this.currentAction = 'edit';
      this.displayDataOnEdit();
    }
  }


  private async displayDataOnEdit() {
    console.log('[DEBUG] inputValue inicial:', this.inputValue);

    const data = this.inputValue.value;
    if (!data || data.length === 0) {
      console.log('[DEBUG] Nenhum valor em inputValue para carregar.');
      return;
    }

    const apiUrl = environment.backendUrl + '/' + this.apiUrl;
    console.log('[DEBUG] Buscando dados de edição em:', apiUrl);

    this.getItensFromApiOnEdit(data, apiUrl).subscribe((items) => {
      console.log('[DEBUG] Itens recebidos da API:', items);
      this.itemsDisplayed = items;

      let nameClass = this.dataToCreatePage.attributes[this.index].className;
      nameClass = nameClass.charAt(0).toLowerCase() + nameClass.slice(1);

      let jsonPath = environment.jsonPath + nameClass + ".json";

      this.formGeneratorService.getJSONFromDicionario(jsonPath)
        .pipe(takeUntil(this.ngUnsubscribe))
        .subscribe((JSONDictionary: IPageStructure) => {
          this.subClassJSONDictionary = JSONDictionary;
          const { itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm } =
            this.getAttributesToSubForm(JSONDictionary);

          this.createItemsOnList(this.itemsDisplayed, itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm);
          this.eventSelectedValues.emit(data);
        });
    });
  }

  private async displayDataOnEditBeforeSave() {
    console.log('[DEBUG] inputValue inicial:', this.inputValue);

    const data = this.inputValue.value;
    if (!data || data.length === 0) {
      console.log('[DEBUG] Nenhum valor em inputValue para carregar.');
      return;
    }

    // Usar diretamente os dados do FormControl
    this.itemsDisplayed = data;
    console.log('[DEBUG] Itens carregados diretamente do inputValue:', this.itemsDisplayed);
    // Agora gerar o subform
    let nameClass = this.dataToCreatePage.attributes[this.index].className;
    nameClass = nameClass.charAt(0).toLowerCase() + nameClass.slice(1);
    const jsonPath = environment.jsonPath + nameClass + ".json";

    this.formGeneratorService.getJSONFromDicionario(jsonPath)
      .pipe(takeUntil(this.ngUnsubscribe))
      .subscribe((JSONDictionary: IPageStructure) => {
        this.subClassJSONDictionary = JSONDictionary;
        const { itemDisplayedOnSubFormType, objectDisplayedValueOnSubForm, attributesOnSubForm } =
          this.getAttributesToSubForm(JSONDictionary);

        this.createItemsOnList(
          this.itemsDisplayed,
          itemDisplayedOnSubFormType,
          objectDisplayedValueOnSubForm,
          attributesOnSubForm
        );

        this.eventSelectedValues.emit(data);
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

}