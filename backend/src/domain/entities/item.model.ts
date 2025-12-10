import { BaseResourceModel } from "./baseResource.model"  
import { Alternativa } from "./alternativa.model"; 
import { Sessao } from "./sessao.model"; 
import { Formulario } from "./formulario.model"; 


export interface IItem extends BaseResourceModel { 
  codigo?: number
  descricao?: string
  tipoPergunta?: string
  obrigatoria?: boolean
  outro?: boolean
  alternativa?: Alternativa[]
  sessao?: Sessao
  formulario?: Formulario
  createdAt?: string 
} 
export class Item extends BaseResourceModel implements IItem{ 
  codigo?: number
  descricao?: string
  tipoPergunta?: string
  obrigatoria?: boolean
  outro?: boolean
  alternativa?: Alternativa[]
  sessao?: Sessao
  formulario?: Formulario
  createdAt?: string 
  constructor(input: IItem){
    super();
    this.id = input.id;
    this.codigo = input.codigo;
    this.descricao = input.descricao;
    this.tipoPergunta = input.tipoPergunta;
    this.obrigatoria = input.obrigatoria;
    this.outro = input.outro;
    this.alternativa = input.alternativa;
    this.sessao = input.sessao;
    this.formulario = input.formulario;
    this.createdAt = input.createdAt; 
 }

  static fromJson(jsonData: any) : Item { 
    return new Item(jsonData);
  } 
}
