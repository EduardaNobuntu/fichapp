import { BaseResourceModel } from "app/shared/models/base-resource.model"; 

export class Alternativa extends BaseResourceModel {
    id?: any;
    codigoAlternativa?: number;
    descricaoAlternativa?: string;

    static fromJson(jsonData: any): Alternativa{ 
        return Object.assign(new Alternativa(), jsonData); 
    } 
}

