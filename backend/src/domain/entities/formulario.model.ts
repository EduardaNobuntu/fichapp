import { BaseResourceModel } from "./baseResource.model"
import { FieldFile } from "./fieldFile.model";
import { Sessao } from "./sessao.model";
import { Item } from "./item.model";
import { Transmissao } from "./transmissao.model";
import { Contato } from "./contato.model";


export interface IFormulario extends BaseResourceModel {
  nome?: string
  ativo?: boolean
  descricao?: string
  dataHoraInicio?: Date
  dataHoraFinal?: Date
  numRespostaRelatorio?: number
  alternarEmSessoes?: boolean
  icone?: FieldFile
  sessoes?: Sessao[]
  item?: Item[]
  corpoDoEmail?: string
  assuntoEmail?: string
  //mensagemTransmissao?: string
  contato?: Contato[]
  createdAt?: string
}
export class Formulario extends BaseResourceModel implements IFormulario {
  nome?: string
  ativo?: boolean
  descricao?: string
  dataHoraInicio?: Date
  dataHoraFinal?: Date
  numRespostaRelatorio?: number
  alternarEmSessoes?: boolean
  icone?: FieldFile
  sessoes?: Sessao[]
  item?: Item[]
    corpoDoEmail?: string

 assuntoEmail?: string
  //mensagemTransmissao?: string
  contato?: Contato[]
  createdAt?: string
  constructor(input: IFormulario) {
    super();
    this.id = input.id;
    this.nome = input.nome;
    this.ativo = input.ativo;
    this.descricao = input.descricao;
    this.dataHoraInicio = input.dataHoraInicio;
    this.dataHoraFinal = input.dataHoraFinal;
    this.numRespostaRelatorio = input.numRespostaRelatorio;
    this.alternarEmSessoes = input.alternarEmSessoes;
    this.icone = input.icone;
    this.sessoes = input.sessoes;
    this.item = input.item;
    this.corpoDoEmail = input.corpoDoEmail;
    this.assuntoEmail = input.assuntoEmail;
    //this.mensagemTransmissao = input.mensagemTransmissao;
    this.contato = input.contato;
    this.createdAt = input.createdAt;
  }

  static fromJson(jsonData: any): Formulario {
    return new Formulario(jsonData);
  }
}
