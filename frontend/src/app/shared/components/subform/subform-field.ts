import { FormField } from 'app/shared/models/form-field';
import { FormControl } from '@angular/forms';
import { ICreateComponentParams } from 'app/shared/services/form-generator.service';
import { IPageStructure } from 'app/shared/models/pageStructure';
import { SubformComponent } from './subform.component';

export class SubFormField implements FormField {

  constructor(public dataToCreatePage: IPageStructure) {
  }

  createFormField(createComponentData: ICreateComponentParams): FormControl {
    if (this.dataToCreatePage == null) console.warn('[DEBUG] Dados de criação de pagina não obtidos');
    if (createComponentData.target == null) console.warn('[DEBUG] Target não instanciada');
    let createdComponentRef = createComponentData.target.createComponent(SubformComponent);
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
    return createdComponent.inputValue;
  }
}