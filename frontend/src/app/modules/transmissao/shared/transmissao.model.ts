import { Contato } from "app/modules/contato/shared/contato.model";
import { Formulario } from "app/modules/formulario/shared/formulario.model";

import { BaseResourceModel } from "app/shared/models/base-resource.model"; 

export class Transmissao extends BaseResourceModel {
    id?: any;
    nome?: string;
    assunto?: string;
    mensagem?: string;
    emailRemetente?: string;
    emailSenha?: string;
    //contato?: Contato[];
   // formulario?: Formulario;

    static fromJson(jsonData: any): Transmissao{ 
        return Object.assign(new Transmissao(), jsonData); 
    } 
}

