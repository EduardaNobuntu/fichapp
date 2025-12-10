import { Formulario } from "app/modules/formulario/shared/formulario.model";
import { BaseResourceModel } from "app/shared/models/base-resource.model"; 

export class Contato extends BaseResourceModel {
    id?: any;
    nome?: string;
    email?: string;
    telefone?: number;
    formulario?: Formulario;

    static fromJson(jsonData: any): Contato{ 
        return Object.assign(new Contato(), jsonData); 
    } 
}

