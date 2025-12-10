import { FormControl } from '@angular/forms';
import { FormField } from 'app/shared/models/form-field';
import { ICreateComponentParams } from 'app/shared/services/form-generator.service';
import { TextEditorComponent } from './text-editor.component';


export class TextEditorField implements FormField {
    createFormField(createComponentData: ICreateComponentParams): FormControl {
        let createdComponent = createComponentData.target.createComponent(TextEditorComponent);
        const component = createdComponent.instance;

        component.label = createComponentData.labelTittle;
        component.isRequired = createComponentData.isRequired;
        component.className = createComponentData.className;

        component.ngAfterViewInit();
        return createdComponent.instance.inputValue;
    }
}