import { Formulario } from "app/modules/formulario/shared/formulario.model";
import { Contato } from "app/modules/contato/shared/contato.model";

import { BaseResourceModel } from "app/shared/models/base-resource.model";

export class RegistroDoFormulario extends BaseResourceModel {
    id?: any;
    formulario?: Formulario;
    usuario?: Contato;
    itemDoFormulario?: any;
    detalhesDoRegistro?: string;
    dataDeRegistro?: any;
    registroByLink?: string;
    wasEdited?: boolean;
    editedBy?: string;
    editedAt?: string;

    static fromJson(jsonData: any): RegistroDoFormulario {
        return Object.assign(new RegistroDoFormulario(), jsonData);
    }
}

