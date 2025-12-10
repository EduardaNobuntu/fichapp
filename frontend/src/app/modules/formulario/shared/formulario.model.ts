import { FieldFile } from "app/shared/models/file.model";
import { Sessao } from "app/modules/sessao/shared/sessao.model";
import { Item } from "app/modules/item/shared/item.model";
import { Transmissao } from "app/modules/transmissao/shared/transmissao.model";

import { BaseResourceModel } from "app/shared/models/base-resource.model";
import { Contato } from "app/modules/contato/shared/contato.model";

export class Formulario extends BaseResourceModel {
    id?: any;
    nome?: string;
    ativo?: boolean;
    descricao?: string;
    dataHoraInicio?: Date;
    dataHoraFinal?: Date;
    numRespostaRelatorio?: number;
    alternarEmSessoes?: boolean;
    icone?: FieldFile;
    sessoes?: Sessao[];
    item?: Item[];
    corpoDoEmail?: string;
    assuntoEmail?: string;
    //mensagemTransmissao?: string;
    contato?: Contato[];

    static fromJson(jsonData: any): Formulario {
        return Object.assign(new Formulario(), jsonData);
    }
}

