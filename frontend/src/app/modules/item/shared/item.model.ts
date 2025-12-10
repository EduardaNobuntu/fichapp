import { Alternativa } from "app/modules/alternativa/shared/alternativa.model";
import { Sessao } from "app/modules/sessao/shared/sessao.model";
import { Formulario } from "app/modules/formulario/shared/formulario.model";

import { BaseResourceModel } from "app/shared/models/base-resource.model"; 

export class Item extends BaseResourceModel {
    id?: any;
    codigo?: number;
    descricao?: string;
    tipoPergunta?: string;
    obrigatoria?: boolean;
    outro?: boolean;
    alternativa?: Alternativa[];
    sessao?: Sessao;
    formulario?: Formulario;

    static fromJson(jsonData: any): Item{ 
        return Object.assign(new Item(), jsonData); 
    } 
}

