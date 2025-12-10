import { BaseResourceModel } from "./baseResource.model"  


export interface ISessao extends BaseResourceModel { 
  codigoSessao?: number
  tituloSessao?: string
  Formulario?: number
  createdAt?: string 
} 
export class Sessao extends BaseResourceModel implements ISessao{ 
  codigoSessao?: number
  tituloSessao?: string
  Formulario?: number
  createdAt?: string 
  constructor(input: ISessao){
    super();
    this.id = input.id;
    this.codigoSessao = input.codigoSessao;
    this.tituloSessao = input.tituloSessao;
    this.Formulario = input.Formulario;
    this.createdAt = input.createdAt; 
 }

  static fromJson(jsonData: any) : Sessao { 
    return new Sessao(jsonData);
  } 
}
