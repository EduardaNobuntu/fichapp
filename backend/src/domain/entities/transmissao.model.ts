import { BaseResourceModel } from "./baseResource.model"  
import { Contato } from "./contato.model"; 
import { Formulario } from "./formulario.model"; 


export interface ITransmissao extends BaseResourceModel { 
  nome?: string
  assunto?: string
  mensagem?: string
  emailRemetente?: string
  emailSenha?: string
  //contato?: Contato[]
 // formulario?: Formulario
  createdAt?: string 
} 
export class Transmissao extends BaseResourceModel implements ITransmissao{ 
  nome?: string
  assunto?: string
  mensagem?: string
  emailRemetente?: string
  emailSenha?: string
  //contato?: Contato[]
  //formulario?: Formulario
  createdAt?: string 
  constructor(input: ITransmissao){
    super();
    this.id = input.id;
    this.nome = input.nome;
    this.assunto = input.assunto;
    this.mensagem = input.mensagem;
    this.emailRemetente = input.emailRemetente;
    this.emailSenha = input.emailSenha;
   // this.contato = input.contato;
   // this.formulario = input.formulario;
    this.createdAt = input.createdAt; 
 }

  static fromJson(jsonData: any) : Transmissao { 
    return new Transmissao(jsonData);
  } 
}
