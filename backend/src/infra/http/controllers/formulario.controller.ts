import { NextFunction, Request, Response } from "express";
import { BaseController } from "./base.controller";
import { NotFoundError } from "../../../errors/notFound.error";
import { Formulario, IFormulario } from "../../../domain/entities/formulario.model";
import FormularioRepository from "../../../domain/repositories/formulario.repository";
import TenantConnection from "../../../domain/entities/tenantConnection.model";
import { ValidationError } from "sequelize";
import path from "path";
import fs from "fs";
import { Sequelize, Op } from "sequelize";


export class FormularioController {

  async create(req: Request, res: Response, next: NextFunction) {
    console.log("==== FORMULARIO CONTROLLER CREATE INICIADO ====");
    const bodyForLog = { ...req.body };
    delete bodyForLog.tenantConnection;
    console.log("body do formulario", JSON.stringify(bodyForLog, null, 2));
    console.log("==== FIM DO BODY ====");

    try {
      if (!req.body.tenantConnection) {
        throw new NotFoundError("Não foi definido tenant para uso.");
      }

      const tenantConnection = req.body.tenantConnection as TenantConnection;
      const FormularioModel = tenantConnection.models!.get("Formulario");
      const SessaoModel = tenantConnection.models!.get("Sessao");
      const ItemModel = tenantConnection.models!.get("Item");
      const AlternativaModel = tenantConnection.models!.get("Alternativa");
      const ContatoModel = tenantConnection.models!.get("Contato");

      // Criar formulário
      const formularioData = {
        nome: req.body.nome,
        ativo: req.body.ativo,
        descricao: req.body.descricao,
        dataHoraInicio: req.body.dataHoraInicio,
        dataHoraFinal: req.body.dataHoraFinal,
        numRespostaRelatorio: req.body.numRespostaRelatorio,
        alternarEmSessoes: req.body.alternarEmSessoes,
        icone: req.body.icone,
        corpoDoEmail: req.body.corpoDoEmail,
        assuntoEmail: req.body.assuntoEmail,
      };

      const result = await FormularioModel.create(formularioData);
      const createdSessions = new Map<number, number>(); // codigoSessao -> sessaoId

      // Criar sessões e itens
      if (Array.isArray(req.body.sessoes)) {
        for (const sessaoData of req.body.sessoes) {
          if (!sessaoData?.tituloSessao && !sessaoData?.codigoSessao) continue;

          const sessaoToCreate = {
            codigoSessao: sessaoData.codigoSessao,
            tituloSessao: sessaoData.tituloSessao,
            Formulario: result.id
          };
          const createdSession = await SessaoModel.create(sessaoToCreate);
          createdSessions.set(sessaoData.codigoSessao, createdSession.id);

          // Criar subitens (itens dentro da sessão)
          if (Array.isArray(sessaoData.subitens)) {
            for (const subitem of sessaoData.subitens) {
              if (!subitem?.descricao && !subitem?.tipoPergunta) continue;

              const itemToCreate = {
                codigo: subitem.codigo,
                descricao: subitem.descricao,
                tipoPergunta: subitem.tipoPergunta,
                obrigatoria: subitem.obrigatoria,
                outro: subitem.outro,
                sessao: createdSession.id,
                Formulario: result.id
              };
              const createdItem = await ItemModel.create(itemToCreate);

              // Criar alternativas
              if (Array.isArray(subitem.alternativa)) {
                for (const altData of subitem.alternativa) {
                  if (!altData?.descricaoAlternativa) continue;
                  await AlternativaModel.create({
                    descricaoAlternativa: altData.descricaoAlternativa,
                    codigoAlternativa: altData.codigoAlternativa,
                    Item: createdItem.id
                  });
                }
              }
            }
          }
        }
      }

      // Criar itens fora de sessões
      if (Array.isArray(req.body.item)) {
        for (const itemData of req.body.item) {
          if (!itemData?.descricao && !itemData?.tipoPergunta) continue;

          const sessaoId =
            createdSessions.get(Number(itemData.sessao)) ||
            null;

          await ItemModel.create({
            codigo: itemData.codigo,
            descricao: itemData.descricao,
            tipoPergunta: itemData.tipoPergunta,
            obrigatoria: itemData.obrigatoria,
            outro: itemData.outro,
            sessao: sessaoId,
            Formulario: result.id
          });
        }
      }

      // Criar contatos
      if (Array.isArray(req.body.contato)) {
        for (const contatoData of req.body.contato) {
          if (!contatoData?.nome && !contatoData?.email) continue;

          await ContatoModel.create({
            nome: contatoData.nome,
            email: contatoData.email,
            telefone: contatoData.telefone,
            Formulario: result.id
          });
        }
      }

      res.status(201).json(result);
    } catch (error) {
      if (error instanceof ValidationError) {
        const validationMessages = error.errors.map(err => err.message);
        return res.status(400).json({
          error: "Erro de validação",
          details: validationMessages
        });
      }
      console.error("[FORMULARIO CONTROLLER] Erro geral:", error);
      next(error);
    }
  }

  async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      console.log('[FormularioController.findAll] Iniciando findAll');
      console.log('[FormularioController.findAll] Headers:', req.headers);
      console.log('[FormularioController.findAll] Body:', req.body);
      if (req.body.tenantConnection == undefined) {
        console.error('[FormularioController.findAll] tenantConnection não definido!');
        throw new NotFoundError("Não foi definido tenant para uso.");
      }
      const formularioRepository: FormularioRepository = new FormularioRepository(req.body.tenantConnection as TenantConnection);
      const baseController: BaseController<IFormulario, Formulario> = new BaseController(formularioRepository, "formulario");
      console.log('[FormularioController.findAll] Chamando baseController.findAll');
      baseController.findAll(req, res, next);
    } catch (error) {
      console.error('[FormularioController.findAll] Erro:', error);
      next(error);
    }
  }

  async findById(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.body.tenantConnection) throw new NotFoundError("Tenant não definido.");
      const tenantConnection = req.body.tenantConnection as TenantConnection;

      const FormularioModel = tenantConnection.models!.get("Formulario");
      const SessaoModel = tenantConnection.models!.get("Sessao");
      const ItemModel = tenantConnection.models!.get("Item");
      const AlternativaModel = tenantConnection.models!.get("Alternativa");
      const ContatoModel = tenantConnection.models!.get("Contato");

      const id = Number(req.params.id);

      const formulario = await FormularioModel.findByPk(id, {
        include: [
          {
            model: SessaoModel,
            as: "ALIASsessoesALIASformularioALIAS",
            include: [
              {
                model: ItemModel,
                as: "ALIASsessaoALIASitem",
                include: [
                  { model: AlternativaModel, as: "ALIASalternativaALIASitemALIAS" }
                ]
              }
            ]
          },
          {
            model: ItemModel,
            as: "ALIASitemALIASformularioALIAS",
            include: [
              { model: AlternativaModel, as: "ALIASalternativaALIASitemALIAS" }
            ]
          },
          {
            model: ContatoModel,
            as: "ALIAScontatosALIASformularioALIAS"
          }
        ]
      });

      if (!formulario) return res.status(404).json({ message: "Formulário não encontrado." });

      // Converte para JSON puro
      const f = formulario.toJSON();

      // Mapeia os aliases para nomes limpos
      const response = {
        ...f,
        sessoes: f.ALIASsessoesALIASformularioALIAS || [],
        item: f.ALIASitemALIASformularioALIAS || [],
        contato: f.ALIAScontatosALIASformularioALIAS || []
      };
      delete response.ALIASsessoesALIASformularioALIAS;
      delete response.ALIASitemALIASformularioALIAS;
      delete response.ALIAScontatosALIASformularioALIAS;
      console.log(response)
      res.status(200).json(response);
    } catch (error) {
      console.error("[FORMULARIO CONTROLLER] Erro no findById:", error);
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    console.log("==== FORMULARIO CONTROLLER UPDATE INICIADO ====");

    try {
      console.log("req.body", req.body)
      if (!req.body.tenantConnection) {
        throw new NotFoundError("Não foi definido tenant para uso.");
      }

      const tenantConnection = req.body.tenantConnection as TenantConnection;

      if (!(tenantConnection.connection instanceof Sequelize)) {
        throw new Error("A conexão do tenant não é Sequelize. Transações não suportadas.");
      }

      const { sessoes, item, contato, ...formularioData } = req.body;

      const FormularioModel = tenantConnection.models!.get("Formulario");
      const SessaoModel = tenantConnection.models!.get("Sessao");
      const ItemModel = tenantConnection.models!.get("Item");
      const AlternativaModel = tenantConnection.models!.get("Alternativa");
      const ContatoModel = tenantConnection.models!.get("Contato");

      await tenantConnection.connection.transaction(async (t) => {
        // === Atualiza dados principais do formulário ===
        await FormularioModel.update(formularioData, {
          where: { id: req.body.id },
          transaction: t,
        });


        // === Sincroniza sessões, itens e alternativas ===
        const createdSessions = new Map();
        const activeSessionIds = []; // Guarda IDs das sessões que vieram no body
        const allActiveItemIds = new Set(); // Guarda TODOS os IDs de itens (com e sem sessão)

        // 1. Processa SESSÕES e SUBITENS (itens COM sessão)
        if (Array.isArray(sessoes)) {
          for (const sessaoData of sessoes) {
            if (!sessaoData?.tituloSessao && !sessaoData?.codigoSessao) continue;

            const sessaoPayload = {
              codigoSessao: sessaoData.codigoSessao,
              tituloSessao: sessaoData.tituloSessao,
              Formulario: req.body.id,
            };

            let sessaoInstance;

            if (sessaoData.id) {
              await SessaoModel.update(sessaoPayload, {
                where: { id: sessaoData.id, Formulario: req.body.id },
                transaction: t,
              });
              sessaoInstance = { id: sessaoData.id };
            } else {
              sessaoInstance = await SessaoModel.create(sessaoPayload, {
                transaction: t,
              });
            }

            activeSessionIds.push(sessaoInstance.id);
            createdSessions.set(sessaoData.codigoSessao, sessaoInstance.id);

            // === Sincroniza subitens ===
            if (Array.isArray(sessaoData.subitens)) {
              for (const subitem of sessaoData.subitens) {
                if (!subitem?.descricao) continue;

                const itemPayload = {
                  codigo: subitem.codigo,
                  descricao: subitem.descricao,
                  tipoPergunta: subitem.tipoPergunta,
                  obrigatoria: subitem.obrigatoria,
                  outro: subitem.outro,
                  sessao: sessaoInstance.id,
                  Formulario: req.body.id,
                };

                let itemCreated;

                if (subitem.id) {
                  await ItemModel.update(itemPayload, {
                    where: { id: subitem.id }, // Atualiza o item, movendo-o para esta sessão
                    transaction: t,
                  });
                  itemCreated = { id: subitem.id };
                } else {
                  itemCreated = await ItemModel.create(itemPayload, {
                    transaction: t,
                  });
                }
                allActiveItemIds.add(itemCreated.id); // Adiciona na lista GERAL

                // === Sincroniza Alternativas ===
                const activeAlternativaIds = [];
                console.log("nesubitem", subitem.alternativa);
                if (Array.isArray(subitem.alternativa)) {
                  for (const alt of subitem.alternativa) {
                    if (!alt?.descricaoAlternativa) continue;

                    const altPayload = {
                      descricaoAlternativa: alt.descricaoAlternativa,
                      codigoAlternativa: alt.codigoAlternativa,
                      Item: itemCreated.id,
                    };

                    let altInstance;
                    if (alt.id) {
                      await AlternativaModel.update(altPayload, {
                        where: { id: alt.id, Item: itemCreated.id },
                        transaction: t,
                      });
                      altInstance = { id: alt.id };
                    } else {
                      altInstance = await AlternativaModel.create(altPayload, {
                        transaction: t,
                      });
                    }
                    activeAlternativaIds.push(altInstance.id);
                  }
                }

                // APAGA alternativas órfãs (que estavam no DB mas não vieram no body)
                if (AlternativaModel) {
                  await AlternativaModel.destroy({
                    where: {
                      Item: itemCreated.id,
                      id: { [Op.notIn]: activeAlternativaIds },
                    },
                    transaction: t,
                  });
                }
              }
            }
            // NÃO HÁ LIMPEZA DE ITENS AQUI
          }
        }

        // 2. APAGA sessões órfãs (DEPOIS de processar os subitens)
        if (SessaoModel) {
          await SessaoModel.destroy({
            where: {
              Formulario: req.body.id,
              id: { [Op.notIn]: activeSessionIds },
            },
            transaction: t,
          });
        }

        // 3. Processa ITENS (incluindo os "sem sessão")
        if (Array.isArray(item) && ItemModel) {
          for (const i of item) {
            if (!i) continue;

            let currentItemId;
            let isNewItem = false;

            // Apenas ID
            if (typeof i === "number" || typeof i === "string") {
              currentItemId = i;
            }
            // Objeto com ID
            else if (typeof i === "object" && i.id) {
              currentItemId = i.id;
            }
            // Novo item
            else if (typeof i === "object" && (i.codigo || i.descricao)) {
              const newItem = await ItemModel.create(
                { ...i, sessao: i.sessao ?? null, Formulario: req.body.id },
                { transaction: t }
              );
              currentItemId = newItem.id;
              isNewItem = true;
            }

            if (!currentItemId) continue;

            // Adiciona na lista GERAL
            allActiveItemIds.add(currentItemId);

            // Se NÃO for novo E NÃO foi processado no loop de sessões:
            // Isso significa que é um item "sem sessão" (ou sendo movido para "sem sessão")
            // Precisamos atualizar seus dados e garantir que `sessao` seja null.
            const alreadyProcessedInSession = Array.from(allActiveItemIds).includes(currentItemId);

            if (!isNewItem && typeof i === "object") {
              // É um objeto (tem dados para atualizar)
              await ItemModel.update(
                {
                  codigo: i.codigo,
                  descricao: i.descricao,
                  tipoPergunta: i.tipoPergunta,
                  obrigatoria: i.obrigatoria,
                  outro: i.outro,
                  // Se o item 'i' definir 'sessao', respeite. Senão, é nulo.
                  sessao: i.sessao ?? null,
                  Formulario: req.body.id,
                },
                { where: { id: currentItemId }, transaction: t }
              );
            } else if (!isNewItem && (typeof i === "number" || typeof i === "string")) {
              // É apenas um ID. Se não foi processado na sessão, é um item sem sessão.
              // Precisamos verificar se ele *estava* em uma sessão antes.
              // A lógica de `allActiveItemIds.add` já o protege da exclusão.
              // Mas, precisamos garantir que ele fique sem sessão.

              // Buscamos o item para ver se ele já está na lista de processados (pelo loop de sessão)
              let found = false;
              for (const id of allActiveItemIds) {
                if (id === currentItemId) {
                  found = true;
                  break;
                }
              }

              if (!found) {
                // Não foi processado na sessão, garanta que está sem sessão
                await ItemModel.update(
                  { Formulario: req.body.id, sessao: null },
                  { where: { id: currentItemId }, transaction: t }
                );
              }
            }
          }
        }

        // 4. Limpeza FINAL de Itens Órfãos
        // Apaga os itens do formulário que não estão na lista GERAL
        if (ItemModel) {
          const finalActiveItemIds = Array.from(allActiveItemIds);

          await ItemModel.destroy({
            where: {
              Formulario: req.body.id,
              id: { [Op.notIn]: finalActiveItemIds },
            },
            transaction: t,
          });
        }

        // === Contatos ===
        if (Array.isArray(contato) && ContatoModel) {
          for (const c of contato) {
            if (!c) continue;

            if (typeof c === "number" || typeof c === "string") {
              await ContatoModel.update(
                { Formulario: req.body.id },
                { where: { id: c }, transaction: t }
              );
            } else if (typeof c === "object" && c.id) {
              await ContatoModel.update(
                { Formulario: req.body.id, ...c },
                { where: { id: c.id }, transaction: t }
              );
            } else if (typeof c === "object" && (c.nome || c.email)) {
              await ContatoModel.create(
                { ...c, Formulario: req.body.id },
                { transaction: t }
              );
            }
          }
        }
      });

      console.log("==== FORMULARIO CONTROLLER UPDATE FINALIZADO ====");
      res.status(200).json({ success: true });
    } catch (error) {
      console.error("[FORMULARIO CONTROLLER UPDATE] Erro:", error);
      next(error);
    }
  }

  async getCount(req: Request, res: Response, next: NextFunction) {
    try {
      if (req.body.tenantConnection == undefined) {
        throw new NotFoundError("Não foi definido tenant para uso.");
      }
      const formularioRepository: FormularioRepository = new FormularioRepository(req.body.tenantConnection as TenantConnection);
      const baseController: BaseController<IFormulario, Formulario> = new BaseController(formularioRepository, "formulario");

      baseController.getCount(req, res, next);
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      if (req.body.tenantConnection == undefined) {
        throw new NotFoundError("Não foi definido tenant para uso.");
      }
      const formularioRepository: FormularioRepository = new FormularioRepository(req.body.tenantConnection as TenantConnection);
      const baseController: BaseController<IFormulario, Formulario> = new BaseController(formularioRepository, "formulario");

      baseController.delete(req, res, next);
    } catch (error) {
      next(error);
    }
  }

  async customQuery(req: Request, res: Response, next: NextFunction) {
    try {
      if (req.body.tenantConnection == undefined) {
        throw new NotFoundError("Não foi definido tenant para uso.");
      }
      const formularioRepository: FormularioRepository = new FormularioRepository(req.body.tenantConnection as TenantConnection);
      const baseController: BaseController<IFormulario, Formulario> = new BaseController(formularioRepository, "formulario");

      baseController.findCustom(req, res, next);
    } catch (error) {
      next(error);
    }
  }

  async exportToJson(req: Request, res: Response, next: NextFunction) {
    try {
      console.log('[FormularioController.exportToJson] Iniciando exportToJson');
      console.log('[FormularioController.exportToJson] Headers:', req.headers);
      console.log('[FormularioController.exportToJson] Body:', req.body);
      console.log('[FormularioController.exportToJson] Params:', req.params);
      if (req.body.tenantConnection == undefined) {
        console.error('[FormularioController.exportToJson] tenantConnection não definido!');
        throw new NotFoundError("Não foi definido tenant para uso.");
      }
      const formularioRepository: FormularioRepository = new FormularioRepository(req.body.tenantConnection as TenantConnection);
      let jsonData;
      try {
        jsonData = await formularioRepository.exportFormularioToJson(parseInt(req.params.id, 10));
      } catch (repoError) {
        console.error('[FormularioController.exportToJson] Erro no repository:', repoError);
        let errorMsg = repoError;
        if (repoError && typeof repoError === 'object' && 'message' in repoError) {
          errorMsg = (repoError as any).message;
        }
        return res.status(500).json({
          message: 'Erro ao exportar formulário para JSON',
          error: errorMsg
        });
      }
      res.status(200).json({
        data: jsonData,
      });
    } catch (error) {
      console.error('[FormularioController.exportToJson] Erro:', error);
      let errorMsg = error;
      if (error && typeof error === 'object' && 'message' in error) {
        errorMsg = (error as any).message;
      }
      return res.status(500).json({
        message: 'Erro interno no exportToJson',
        error: errorMsg
      });
    }
  }

  saveJson = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const jsonData = req.body;

      // Remove referências circulares, se necessário
      const safeJsonData = JSON.parse(JSON.stringify(jsonData, this.getCircularReplacer()));

      // Filtrar apenas os dados necessários
      const filteredData = {
        config: safeJsonData.config,
        attributes: safeJsonData.attributes,
      };

      // Certifique-se de que o nome do arquivo seja baseado apenas no campo necessário
      const nameJson = filteredData.config.name;

      // Caminho para salvar o arquivo na pasta temporária do sistema (cloud safe)
      const os = await import('os');
      const tempDir = os.tmpdir();
      const filePath = path.join(tempDir, `formulario_${nameJson}.json`);

      // Salva o JSON no sistema de arquivos
      fs.writeFileSync(filePath, JSON.stringify(filteredData, null, 2), 'utf-8');

      // Converte os dados JSON para um buffer
      const jsonBuffer = Buffer.from(JSON.stringify(filteredData, null, 2), 'utf-8');

      // Define o cabeçalho para download do arquivo
      res.setHeader('Content-Disposition', `attachment; filename="formulario_${nameJson}.json"`);
      res.setHeader('Content-Type', 'application/json');
      console.log(`Arquivo salvo em: ${jsonBuffer}`);
      // Envia o buffer como resposta
      res.status(200).send(jsonBuffer);
    } catch (error) {
      console.error('Erro ao salvar o JSON:', error);
      res.status(500).json({ message: 'Erro interno ao salvar o JSON.' });
    }
  };

  private getCircularReplacer() {
    const seen = new WeakSet();
    return (key: string, value: any) => {
      if (typeof value === "object" && value !== null) {
        if (seen.has(value)) {
          return;
        }
        seen.add(value);
      }
      return value;
    };
  }

  async getItemDoFormulario(req: Request, res: Response, next: NextFunction) {
    console.log("getItemDoFormulario");
    try {
      if (req.body.tenantConnection == undefined) {
        throw new NotFoundError("Não foi definido tenant para uso.");
      }
      const formularioRepository: FormularioRepository = new FormularioRepository(req.body.tenantConnection as TenantConnection);
      const baseController: BaseController<IFormulario, Formulario> = new BaseController(formularioRepository, "formulario");

      const id = parseInt(req.params.id, 10);
      const descricao = req.params.descricao as string;

      const item = await formularioRepository.getItemDoFormulario(id, descricao);
      console.log("Item do formulário:", item);
      res.status(200).json(item);
    } catch (error) {
      next(error);
    }
  }

  async saveSessionTitles(req: Request, res: Response, next: NextFunction) {
    try {
      if (req.body.tenantConnection == undefined) {
        throw new NotFoundError("Não foi definido tenant para uso.");
      }

      console.log('[DEBUG] Dados recebidos no controller:', req.body);

      const formularioRepository: FormularioRepository = new FormularioRepository(req.body.tenantConnection as TenantConnection);
      const { sessionTitles } = req.body;

      console.log('[DEBUG] sessionTitles extraído:', sessionTitles);

      if (!sessionTitles || !Array.isArray(sessionTitles)) {
        return res.status(400).json({ error: "sessionTitles é obrigatório e deve ser um array" });
      }

      console.log('[DEBUG] Chamando saveSessionTitles com:', sessionTitles);
      await formularioRepository.saveSessionTitles(sessionTitles);

      res.status(200).json({
        message: "Títulos de sessão salvos com sucesso",
        savedTitles: sessionTitles
      });
    } catch (error) {
      console.error("Erro ao salvar títulos de sessão:", error);
      next(error);
    }
  }

}
