import { FormField } from 'app/shared/models/form-field';
import { FormControl } from '@angular/forms';
import { ICreateComponentParams } from 'app/shared/services/form-generator.service';
import { IPageStructure, IPageStructureAttribute } from 'app/shared/models/pageStructure';
import { SubformCompositeComponent } from './subform-composite.component';

export class SubFormCompositeField implements FormField {

  constructor(
    public dataToCreatePage: IPageStructure
  ) {
  }

createFormField(createComponentData: ICreateComponentParams): FormControl {
    if (!this.dataToCreatePage) {
        console.warn("Dados de criação de página não obtidos");
        return new FormControl();
    }
    if (!createComponentData.target) {
        console.warn("Target não instanciada");
        return new FormControl();
    }
    const attribute = this.dataToCreatePage.attributes[createComponentData.index];
    const createdComponent = createComponentData.target.createComponent(SubformCompositeComponent).instance;

    // Configurações básicas
    createdComponent.apiUrl = attribute.apiUrl;
    createdComponent.columnsQuantity = 2;
    createdComponent.resourceForm = createComponentData.resourceForm;
    createdComponent.index = createComponentData.index;
    createdComponent.displayedfieldsName = attribute.properties?.map(attr => attr.name) || [];
    createdComponent.fieldsType = attribute.properties?.map(attr => attr.type) || [];
    createdComponent.isSelectable = this.dataToCreatePage.config?.edit;
    createdComponent.selectedItemsLimit = null;
    createdComponent.searchableFields = this.dataToCreatePage.config?.searchableFields;
    createdComponent.className = attribute.className;
    createdComponent.dataToCreatePage = this.dataToCreatePage;
    createdComponent.objectDisplayedValue = this.dataToCreatePage.attributes.map(attr => attr.fieldDisplayedInLabel);
    createdComponent.route = this.dataToCreatePage.config?.route;
    createdComponent.itemsDisplayed = [];
    createdComponent.showXlsxUpload = attribute.showXlsxUpload;


    // Monta tableComposite e associa os itens já criados a cada sessão
    if (!attribute.tableComposite) {
        createdComponent.tableComposite = [];
    } else if (Array.isArray(attribute.tableComposite)) {
        createdComponent.tableComposite = (attribute.tableComposite as unknown as IPageStructureAttribute[]).map(sessao => ({ ...sessao }));
    } else {
        createdComponent.tableComposite = [{ ...(attribute.tableComposite as IPageStructureAttribute) }];
    }

    // Associa os itens já criados a cada sessão (por exemplo, usando a propriedade 'className' ou 'name' para agrupar)
    if (createdComponent.tableComposite.length > 0 && Array.isArray(createdComponent.itemsDisplayed)) {
        createdComponent.tableComposite.forEach(sessao => {
            // Ajuste o campo de associação conforme sua estrutura de dados
            const sessionKey = sessao.className || sessao.name;
            sessao.items = createdComponent.itemsDisplayed.filter(item => {
                // Associa pelo campo de sessão do item, ajuste conforme necessário
                return item.sessao === sessionKey || item.sessaoDoFormulario === sessionKey || item.sessao === sessao || item.sessaoDoFormulario === sessao;
            });
        });
    }


    return createdComponent.inputValue;
}}