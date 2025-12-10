import { BaseResourceModel } from "app/shared/models/base-resource.model";


export class Resposta extends BaseResourceModel {
    id?: any;
    nome?: string;
    idade?: string;

    static fromJson(jsonData: any): Resposta{ 
        return Object.assign(new Resposta(), jsonData); 
    } 
}

