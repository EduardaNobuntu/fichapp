import { BaseResourceModel } from "./baseResource.model"  


export interface IAlternativa extends BaseResourceModel { 
  codigoAlternativa?: number
  descricaoAlternativa?: string
  createdAt?: string 
} 
export class Alternativa extends BaseResourceModel implements IAlternativa{ 
  codigoAlternativa?: number
  descricaoAlternativa?: string
  createdAt?: string 
  constructor(input: IAlternativa){
    super();
    this.id = input.id;
    this.codigoAlternativa = input.codigoAlternativa;
    this.descricaoAlternativa = input.descricaoAlternativa;
    this.createdAt = input.createdAt; 
 }

  static fromJson(jsonData: any) : Alternativa { 
    return new Alternativa(jsonData);
  } 
}
