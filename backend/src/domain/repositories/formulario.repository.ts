import { createDbAdapter } from "../../infra/database/createDb.adapter";
import { IDatabaseAdapter } from "../../infra/database/IDatabase.adapter";
import TenantConnection from "../entities/tenantConnection.model";
import BaseRepository from "./base.repository";
import { IFormulario, Formulario } from "../entities/formulario.model";
import { NotFoundError } from "../../errors/notFound.error";
import Item from "./item.repository";
import { Alternativa } from "../entities/alternativa.model";
import SessaoRepository from "./sessao.repository";

// import * as XLSX from "xlsx"; // Comentado temporariamente - adicionar dependência xlsx no package.json
import setModels from "../../infra/database/sequelize/models/index";

import * as fs from "fs"; // Adicione este import no topo do arquivo


export default class FormularioRepository extends BaseRepository<IFormulario, Formulario> {

  private itemRepo: Item;
  private sessaoRepo?: SessaoRepository;

  constructor(tenantConnection: TenantConnection) {
    const _adapter: IDatabaseAdapter<IFormulario, Formulario> = createDbAdapter<IFormulario, Formulario>(
      tenantConnection.models!.get("Formulario"),
      tenantConnection.databaseType,
      tenantConnection.connection,
      Formulario.fromJson
    );
    super(_adapter, tenantConnection);

    this.itemRepo = new Item(tenantConnection);
    
    // Inicializa repositório de sessão se disponível
    try {
      this.sessaoRepo = new SessaoRepository(tenantConnection);
    } catch (error) {
      console.warn("Repositório de sessão não disponível:", error);
    }
  }



  /**
   * Recebe um arquivo Excel (buffer), lê os dados e cria um novo formulário baseado na primeira linha (campos) e nas demais linhas (itens).
   * @param fileBuffer Buffer do arquivo Excel
   * @returns O formulário criado
   * NOTA: Esta função está comentada pois precisa da dependência 'xlsx' no package.json
   */
  /*
  async createFormularioFromExcel(fileBuffer: Buffer): Promise<Formulario> {
  // Loga as chaves dos models disponíveis
  // Obtém os models diretamente do index.ts
  const models = await setModels(this.tenantConnection);
  console.log("Models disponíveis via index.ts:", Array.from(models.keys()));
    // Lê todas as abas do Excel
    const workbook = XLSX.read(fileBuffer, { type: 'buffer' });

    // --- FORMULARIO ---
    const wsFormulario = workbook.Sheets['formulario'];
    if (!wsFormulario) throw new Error("Aba 'Formulario' não encontrada no Excel.");
    const formularioDataArr = XLSX.utils.sheet_to_json(wsFormulario, { header: 1 });
    if (!formularioDataArr || formularioDataArr.length < 2) throw new Error('Aba formulario vazia ou inválida.');
    const formularioHeaders = formularioDataArr[0] as string[];
    const formularioData = {} as any;
    const formularioRow = formularioDataArr[1] as any[];
    formularioHeaders.forEach((header, idx) => {
      formularioData[header] = formularioRow[idx];
    });

    // --- ITEM ---
    const wsItem = workbook.Sheets['item'];
    if (!wsItem) throw new Error("Aba 'item' não encontrada no Excel.");
    const itemDataArr = XLSX.utils.sheet_to_json(wsItem, { header: 1 });
    const itemHeaders = itemDataArr[0] as string[];
    const items = itemDataArr.slice(1).map((row: any) => {
      const item: any = {};
      itemHeaders.forEach((header, idx) => {
        item[header] = row[idx];
      });
      return item;
    });

    // --- ALTERNATIVA ---
    let alternativas: any[] = [];
    const wsAlternativa = workbook.Sheets['alternativa'];
    if (wsAlternativa) {
      const alternativaDataArr = XLSX.utils.sheet_to_json(wsAlternativa, { header: 1 });
      const alternativaHeaders = alternativaDataArr[0] as string[];
      alternativas = alternativaDataArr.slice(1).map((row: any) => {
        const alt: any = {};
        alternativaHeaders.forEach((header, idx) => {
          alt[header] = row[idx];
        });
        return alt;
      });
    }

    // Associa alternativas aos itens via item_codigo
    if (alternativas.length > 0) {
      for (const item of items) {
        item.ALIASalternativaALIASitemALIAS = alternativas.filter(
          (alt: any) => alt.item_codigo == item.codigo
        );
      }
    }

    // --- TRANSMISSAO ---
    let transmissoes: any[] = [];
    const wsTransmissao = workbook.Sheets['transmissao'];
    if (wsTransmissao) {
      const transmissaoDataArr = XLSX.utils.sheet_to_json(wsTransmissao, { header: 1 });
      const transmissaoHeaders = transmissaoDataArr[0] as string[];
      transmissoes = transmissaoDataArr.slice(1).map((row: any) => {
        const t: any = {};
        transmissaoHeaders.forEach((header, idx) => {
          t[header] = row[idx];
        });
        return t;
      });
    }

    // --- CONTATO ---
    let contatos: any[] = [];
    const wsContato = workbook.Sheets['contato'];
    if (wsContato) {
      const contatoDataArr = XLSX.utils.sheet_to_json(wsContato, { header: 1 });
      const contatoHeaders = contatoDataArr[0] as string[];
      contatos = contatoDataArr.slice(1).map((row: any) => {
        const c: any = {};
        contatoHeaders.forEach((header, idx) => {
          c[header] = row[idx];
        });
        return c;
      });
    }

    // Associa contatos às transmissões via transmissao_nome
    if (contatos.length > 0) {
      for (const transmissao of transmissoes) {
        transmissao.ALIAScontatoALIAStransmissaoALIAS = contatos.filter(
          (c: any) => c.transmissao_nome == transmissao.nome
        );
      }
    }

    // Cria o formulário e associa os itens, alternativas, transmissões e contatos
    const formularioModel = models.get("Formulario");
    const itemModel = models.get("Item");
    const alternativaModel = models.get("Alternativa");
    const transmissaoModel = models.get("Transmissao");
    const contatoModel = models.get("Contato");
    if (!formularioModel) throw new Error("Model 'Formulario' não encontrado nos models do index.ts");
    const formulario = await formularioModel.create(
      {
        ...formularioData,
        ALIASitemALIASformularioALIAS: items,
        ALIAStransmissaoALIASformularioALIAS: transmissoes
      },
      {
        include: [
          {
            model: itemModel,
            as: "ALIASitemALIASformularioALIAS",
            include: [
              { model: alternativaModel, as: "ALIASalternativaALIASitemALIAS" }
            ]
          },
          {
            model: transmissaoModel,
            as: "ALIAStransmissaoALIASformularioALIAS",
            include: [
              { model: contatoModel, as: "ALIAScontatoALIAStransmissaoALIAS" }
            ]
          }
        ]
      }
    );
    return formulario;
  }
  */

  

  async getItemDoFormulario(id: number, descricao: string): Promise<any> {
    const formulario = await this.findById(id);

    if (!formulario) {
      throw new NotFoundError("Formulário não encontrado.");
    }
    const item = formulario.item?.find((item) => item.descricao === descricao);

    if (!item) {
      throw new NotFoundError("Item do formulário não encontrado.");
    }

    return item;
  }


  async exportFormularioToJson(id: number): Promise<any> {
    const formulario = await this.findById(id);

    if (!formulario) {
      throw new NotFoundError("Formulário não encontrado.");
    }

    const sessoes = formulario.item
      ? Array.from(new Set(formulario.item.map((item: any) => item.sessao).filter(Boolean)))
      : [];
    

    const jsonData = {
      config: {
        modified: new Date().toISOString(),
        description: formulario.descricao || "Descrição não disponível",
        name: formulario.nome || "Nome não disponível",
        icone: formulario.icone, // Adiciona o ícone ao config igual nome e descrição
        apiUrl: "api/registrosDoFormulario",
        route: "registrosDoFormulario",
        title: {
          pt: "",
          en: "Dinamic Form Title",
        },
        searchableFields: [],
        localStorage: true,
        filter: true,
        addNew: true,
        edit: true,
        columnsQuantity: formulario.item ? formulario.item.length : 0,
        delete: true,
        isFormStepper:  true,
        isFormSession: formulario.alternarEmSessoes || false,
        steps: formulario.item
          ? formulario.item.map((_, index: number) => (index + 1).toString())
          : [],
        sessions: sessoes,
        saveStepByStep:  true,
        isLinearFormStepper: false,
        showFormHeader: true
      },
      attributes: await Promise.all(
        formulario.item!
          .sort((a: any, b: any) => a.codigo - b.codigo)
          .map(async (attr: any, index: number) => {
            const sessionTitle = await this.getSessionTitle(attr.sessao, attr.sessao.tituloSessao);
            
            return {
              name: attr.descricao,
              itemid: attr.id,
              type: await this.verifyType(attr.tipoPergunta),
              optionList: await this.verifyOptions(attr.tipoPergunta, attr.id),
              selectItemsLimit: 2,
              mask: await this.verifyMask(attr.tipoPergunta),
              isRequired: true,
              visibleCard: true,
              visibleGrid: true,
              visibleFilter: true,
              visibleList: true,
              visibleForm: true,
              step: (index + 1).toString(), // Adiciona um step como string
              session: attr.sessao || "",
              sessionTitle: sessionTitle, // Título da sessão
            };
          })
      ),
    };
    return jsonData;
  }

  private async verifyType(type: string): Promise<string> {
    if (type === "respostaCurta" || type === "paragrafo") {
      return "string";
    } else if (type === "multiplaEscolha" || type === "caixaSelecao" || type === "listaSuspensa") {
      return "selector";
    } else if (type === "uploadDeArquivo") {
      return "upload";
    } else if (type === "escalaLinear") {
      return "avaliacao";
    } else if (type === "gradeDeMultiplaEscolha") {
      return "";
    } else if (type === "gradeDeCaixaDeSelecao") {
      return "";
    } else if (type === "data") {
      return "date";
    } else if (type === "hora") {
      return "time";
    } else if (type === "localizacao") {
      return "location";
    } else if (type === "capturaDeLocalizacao") {
      return "captureLocation";
    } else if (type === "capturaDeFoto") {
      return "picture";
    } else if (type === "capturaDeVideo") {
      return "video";
    } else if (type === "chaveEstrangeira") {
      return "foreignKey";
    }
    throw new Error(`Tipo não suportado: ${type}`);
  }

  private async verifyMask(type: string): Promise<string> {
    if (type === "respostaCurta" || type === "paragrafo") {
      return "Texto";
    } else if (type === "multiplaEscolha" || type === "caixaSelecao" || type === "listaSuspensa") {
      return "Opcoes";
    } else if (type === "uploadDeArquivo") {
      return "Upload";
    } else if (type === "escalaLinear") {
      return "Avaliacao";
    } else if (type === "gradeDeMultiplaEscolha") {
      return "";
    } else if (type === "gradeDeCaixaDeSelecao") {
      return "";
    } else if (type === "data") {
      return "DateTime";
    } else if (type === "hora") {
      return "DateTime";
    } else if (type === "localizacao") {
      return "Localizacao";
    } else if (type === "capturaDeLocalizacao") {
      return "CapturaLocalizacao";
    } else if (type === "capturaDeFoto") {
      return "Foto";
    } else if (type === "capturaDeVideo") {
      return "Video";
    } else if (type === "chaveEstrangeira") {
      return "ChaveEstrangeira";
    }
    throw new Error(`Tipo não suportado: ${type}`);
  }

  private async verifyOptions(type: string, id: number): Promise<any[]> {
    if (type === "multiplaEscolha" || type === "caixaSelecao" || type === "listaSuspensa") {
      const item = await this.itemRepo.findById(id);
      if (!item) {
        throw new NotFoundError(`Item do formulário com ID ${id} não encontrado.`);
      }
      // Se o campo "outro" for true, adiciona uma opção "Outro" ao array de opções
      let options = item.alternativa?.map((op: Alternativa) => ({
        pt: op.descricaoAlternativa || op,
        en: op.descricaoAlternativa || op,
        id: op.descricaoAlternativa || op
      })) || [];
      if (item.outro === true) {
        options.push({
          pt: "Outro",
          en: "Other",
          id: "outro"
        });
      }
      return options;
     
    } else {
      return [];
    }
  }

  /**
   * Obtém o título da sessão baseado no ID, verificando primeiro se existe título personalizado no item
   */
  private async getSessionTitle(sessionId: number, itemTituloSessao?: string): Promise<string> {
    // Se o item já tem um título personalizado, usa ele primeiro
    if (itemTituloSessao && itemTituloSessao.trim() !== '') {
      return itemTituloSessao;
    }
    
    if (!sessionId) {
      return "";
    }
    
    try {
      // Primeiro tenta usar o repositório de sessão
      if (this.sessaoRepo) {
        const sessoes = await this.sessaoRepo.findAll(1, 1000); // Busca até 1000 sessões
        
        const sessao = sessoes.find((s: any) => s.codigoSessao === sessionId);
        
        if (sessao && sessao.tituloSessao) {
          return sessao.tituloSessao;
        }
      }
      
      // Fallback: busca diretamente pelo modelo
      if (this.tenantConnection.models && this.tenantConnection.models.has("SessaoDoFormulario")) {
        const SessaoModel = this.tenantConnection.models.get("SessaoDoFormulario");
        
        const sessao = await SessaoModel.findOne({
          where: { codigoSessao: sessionId }
        });
        
        if (sessao && sessao.tituloSessao) {
          return sessao.tituloSessao;
        }
      }
      
      // Fallback: retorna título baseado no ID
      return `Sessão ${sessionId}`;
    } catch (error) {
      return `Sessão ${sessionId}`;
    }
  }

  /**
   * Salva ou atualiza títulos de sessões no banco de dados
   * Também pode salvar o tituloSessao diretamente nos itens associados
   */
  async saveSessionTitles(sessionTitles: { sessionId: number, title: string }[]): Promise<void> {
    if (!sessionTitles || sessionTitles.length === 0) {
      return;
    }
    
    try {
      for (const sessionData of sessionTitles) {
        // Valida dados de entrada
        if (!sessionData.title || sessionData.title.trim() === '') {
          continue;
        }
        
        if (this.sessaoRepo) {
          // Verifica se a sessão já existe
          const existingSessions = await this.sessaoRepo.findAll(1, 1000);
          const existingSession = existingSessions.find((s: any) => s.codigoSessao === sessionData.sessionId);
          
          if (existingSession) {
            // Atualiza se o título mudou
            if (existingSession.tituloSessao !== sessionData.title) {
              await this.sessaoRepo.update(existingSession.id!, {
                codigoSessao: existingSession.codigoSessao,
                tituloSessao: sessionData.title.trim()
              });
            }
          } else {
            // Cria nova sessão
            await this.sessaoRepo.create({
              codigoSessao: sessionData.sessionId,
              tituloSessao: sessionData.title.trim()
            });
          }
        } else if (this.tenantConnection.models && this.tenantConnection.models.has("SessaoDoFormulario")) {
          // Fallback: usar modelo direto
          const SessaoModel = this.tenantConnection.models.get("SessaoDoFormulario");
          
          const [sessao, created] = await SessaoModel.findOrCreate({
            where: { codigoSessao: sessionData.sessionId },
            defaults: {
              codigoSessao: sessionData.sessionId,
              tituloSessao: sessionData.title.trim()
            }
          });
          
          if (!created && sessao.tituloSessao !== sessionData.title.trim()) {
            await sessao.update({ tituloSessao: sessionData.title.trim() });
          }
          
        }
        
        // Opcional: Atualiza todos os itens da sessão com o novo título
        try {
          const allItems = await this.itemRepo.findAll(1000, 0);
          const sessionItems = allItems.filter(item => item.sessao === sessionData.sessionId);
          
          for (const item of sessionItems) {
            if (item.sessao && item.sessao.tituloSessao !== sessionData.title.trim()) {
              await this.itemRepo.update(item.id!, {
                ...item,
                tituloSessao: sessionData.title.trim()
              });
            }
          }
        } catch (itemUpdateError) {
          console.warn('Erro ao atualizar itens da sessão (não crítico):', itemUpdateError);
        }
      }
      
    } catch (error) {
      console.error('Erro ao salvar títulos de sessão:', error);
      throw error;
    }
  }

  /**
   * Sincroniza títulos de sessão entre itens e tabela de sessões
   * Garante que ambas as tabelas tenham informações consistentes
   */
  async syncSessionTitles(): Promise<void> {
    try {
      // Busca todos os itens que têm títulos personalizados
      const allItems = await this.itemRepo.findAll(1000, 0);
      const itemsWithCustomTitles = allItems.filter(item => 
        item.sessao && item.sessao.tituloSessao && item.sessao.tituloSessao.trim() !== ''
      );
      
      // Agrupa por sessão para evitar duplicatas
      const sessionTitleMap = new Map<number, string>();
      
      itemsWithCustomTitles.forEach(item => {
        const sessionId = Number(item.sessao);
        if (!sessionTitleMap.has(sessionId)) {
          sessionTitleMap.set(sessionId, item.sessao?.tituloSessao!);
        }
      });
      
      // Converte para o formato esperado pelo saveSessionTitles
      const sessionTitlesToSync = Array.from(sessionTitleMap.entries()).map(([sessionId, title]) => ({
        sessionId,
        title
      }));
      
      // Salva na tabela de sessões
      if (sessionTitlesToSync.length > 0) {
        await this.saveSessionTitles(sessionTitlesToSync);
      }
      
    } catch (error) {
      console.error('Erro ao sincronizar títulos de sessão:', error);
      throw error;
    }
  }

  async findAll(limitPerPage: number, offset: number): Promise<Formulario[]> {
    try {
      console.log('=== DEBUG FORMULARIO REPOSITORY ===');
      console.log('findAll chamado - limitPerPage:', limitPerPage, 'offset:', offset);
      console.log('Tipo de banco:', this.tenantConnection.databaseType);
      
      // Se for MongoDB, faz populate do icone
      if (this.tenantConnection.databaseType === 'mongodb') {
        console.log('Usando MongoDB - tentando populate do ícone');
        const model = this.tenantConnection.models!.get("Formulario");
        console.log('Model Formulario disponível:', !!model);
        
        if (model && typeof model.find === 'function') {
          console.log('Executando find com populate...');
          const returnedValues = await model.find({})
            .populate({
              path: 'icone',
              populate: {
                path: 'files'
              }
            })
            .skip(offset)
            .limit(limitPerPage);
          
          console.log('Formulários encontrados:', returnedValues?.length || 0);
          
          if (returnedValues && returnedValues.length > 0) {
            returnedValues.forEach((formulario: any, index: number) => {
              console.log(`Formulário ${index} (${formulario.nome}):`, {
                id: formulario.id || formulario._id,
                nome: formulario.nome,
                icone: formulario.icone ? {
                  id: formulario.icone.id || formulario.icone._id,
                  fieldType: formulario.icone.fieldType,
                  filesCount: formulario.icone.files?.length || 0,
                  files: formulario.icone.files?.map((f: any) => ({
                    id: f.id || f._id,
                    name: f.name,
                    hasDataBlob: !!f.dataBlob
                  })) || []
                } : 'null'
              });
            });
          }
          
          return returnedValues.map((item: any) => Formulario.fromJson(item.toObject ? item.toObject() : item));
        }
      }
      
      console.log('Usando método padrão (não MongoDB ou sem modelo)');
      // Para outros bancos ou se não conseguir fazer populate, usa o método padrão
      return super.findAll(limitPerPage, offset);
    } catch (error) {
      console.error("Erro ao fazer populate do icone:", error);
      console.log("Usando método padrão devido ao erro");
      return super.findAll(limitPerPage, offset);
    }
  }

  async findById(id: number): Promise<Formulario | null> {
    try {
      console.log('=== DEBUG FORMULARIO REPOSITORY findById ===');
      console.log('findById chamado com ID:', id);
      console.log('Tipo de banco:', this.tenantConnection.databaseType);
      
      // Se for MongoDB, faz populate do icone
      if (this.tenantConnection.databaseType === 'mongodb') {
        console.log('Usando MongoDB - tentando populate do ícone');
        const model = this.tenantConnection.models!.get("Formulario");
        console.log('Model Formulario disponível:', !!model);
        
        if (model && typeof model.findById === 'function') {
          console.log('Executando findById com populate...');
          const returnedValue = await model.findById(id)
            .populate({
              path: 'icone',
              populate: {
                path: 'files'
              }
            });
          
          if (!returnedValue) {
            console.log('Formulário não encontrado');
            return null;
          }
          
          console.log('Formulário encontrado:', {
            id: returnedValue.id || returnedValue._id,
            nome: returnedValue.nome,
            icone: returnedValue.icone ? {
              id: returnedValue.icone.id || returnedValue.icone._id,
              fieldType: returnedValue.icone.fieldType,
              filesCount: returnedValue.icone.files?.length || 0,
              files: returnedValue.icone.files?.map((f: any) => ({
                id: f.id || f._id,
                name: f.name,
                hasDataBlob: !!f.dataBlob
              })) || []
            } : 'null'
          });
          
          return Formulario.fromJson(returnedValue.toObject ? returnedValue.toObject() : returnedValue);
        }
      }
      
      console.log('Usando método padrão (não MongoDB ou sem modelo)');
      // Para outros bancos ou se não conseguir fazer populate, usa o método padrão
      return super.findById(id);
    } catch (error) {
      console.error("Erro ao fazer populate do icone:", error);
      console.log("Usando método padrão devido ao erro");
      return super.findById(id);
    }
  }

}
