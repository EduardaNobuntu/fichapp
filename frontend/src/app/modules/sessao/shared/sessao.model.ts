import { BaseResourceModel } from "app/shared/models/base-resource.model"; 

export class Sessao extends BaseResourceModel {
    id?: any;
    codigoSessao?: number;
    tituloSessao?: string;

    static fromJson(jsonData: any): Sessao{ 
        return Object.assign(new Sessao(), jsonData); 
    } 
}

