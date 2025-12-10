import { BaseResourceModel } from "./baseResource.model"
import { Formulario } from "./formulario.model";
import { Contato } from "./contato.model";


export interface IRegistroDoFormulario extends BaseResourceModel {
  formulario?: Formulario
  usuario?: Contato
  itemDoFormulario?: any
  detalhesDoRegistro?: string
  dataDeRegistro?: any
  registroByLink?: string
  wasEdited?: boolean
  editedBy?: string
  editedAt?: string
  createdAt?: string
}
export class RegistroDoFormulario extends BaseResourceModel implements IRegistroDoFormulario {
  formulario?: Formulario
  usuario?: Contato
  itemDoFormulario?: any
  detalhesDoRegistro?: string
  dataDeRegistro?: any
  registroByLink?: string
  wasEdited?: boolean
  editedBy?: string
  editedAt?: string
  createdAt?: string
  constructor(input: IRegistroDoFormulario) {
    super();
    this.id = input.id;
    this.formulario = input.formulario;
    this.usuario = input.usuario;
    this.itemDoFormulario = input.itemDoFormulario;
    this.detalhesDoRegistro = input.detalhesDoRegistro;
    this.dataDeRegistro = input.dataDeRegistro;
    this.registroByLink = input.registroByLink;
    this.wasEdited = input.wasEdited;
    this.editedBy = input.editedBy;
    this.editedAt = input.editedAt;
    this.createdAt = input.createdAt;
  }

  static fromJson(jsonData: any): RegistroDoFormulario {
    return new RegistroDoFormulario(jsonData);
  }
}
