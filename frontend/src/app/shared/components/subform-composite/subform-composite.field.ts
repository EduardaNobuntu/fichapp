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
    if (this.dataToCreatePage == null) console.warn('[DEBUG] Dados de criação de pagina não obtidos');
      if (createComponentData.target == null) console.warn('[DEBUG] Target não instanciada');
      let createdComponentRef = createComponentData.target.createComponent(SubformCompositeComponent);
      let createdComponent = createdComponentRef.instance;
      createdComponent.apiUrl = this.dataToCreatePage.attributes[createComponentData.index].apiUrl;
      createdComponent.columnsQuantity = 2;
      createdComponent.resourceForm = createComponentData.resourceForm;
      createdComponent.index = createComponentData.index;
      createdComponent.displayedfieldsName = this.dataToCreatePage.attributes.map(attribute => attribute.name);
      createdComponent.fieldsType = this.dataToCreatePage.attributes.map(attribute => attribute.type);
      createdComponent.isSelectable = this.dataToCreatePage.config.edit;
      createdComponent.selectedItemsLimit = null;
      createdComponent.searchableFields = this.dataToCreatePage.config.searchableFields;
      createdComponent.className = this.dataToCreatePage.attributes[createComponentData.index].name;
      createdComponent.dataToCreatePage = this.dataToCreatePage;
      createdComponent.objectDisplayedValue = this.dataToCreatePage.attributes.map(attribute => attribute.fieldDisplayedInLabel);
      createdComponent.route = this.dataToCreatePage.config.route;
      createdComponent.sessionTable = this.dataToCreatePage.attributes[createComponentData.index].sessionTable;
      createdComponent.itemsDisplayed = [];
      // Adiciona a variável showXlsxUpload, pode customizar conforme sua lógica
      createdComponent.showXlsxUpload = this.dataToCreatePage.attributes[createComponentData.index].showXlsxUpload;
      createdComponent.route = this.dataToCreatePage.config.route;
    const attribute = this.dataToCreatePage.attributes[createComponentData.index];

          // Monta tableComposite e associa os itens já criados a cada sessão
    if (!attribute.tableComposite) {
        createdComponent.tableComposite = [];
    } else if (Array.isArray(attribute.tableComposite)) {
        createdComponent.tableComposite = (attribute.tableComposite as unknown as IPageStructureAttribute[]).map(sessao => ({ ...sessao }));
    } else {
        createdComponent.tableComposite = [{ ...(attribute.tableComposite as IPageStructureAttribute) }];
    }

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
    }

}