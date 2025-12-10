import { BaseResourceModel } from "./baseResource.model"


export interface IContato extends BaseResourceModel {
  nome?: string
  email?: string
  telefone?: number
  Formulario?: number
  createdAt?: string
}
export class Contato extends BaseResourceModel implements IContato {
  nome?: string
  email?: string
  telefone?: number
  Formulario?: number

  createdAt?: string
  constructor(input: IContato) {
    super();
    this.id = input.id;
    this.nome = input.nome;
    this.email = input.email;
    this.telefone = input.telefone;
    this.Formulario = input.Formulario;
    this.createdAt = input.createdAt;
  }

  static fromJson(jsonData: any): Contato {
    return new Contato(jsonData);
  }
}
