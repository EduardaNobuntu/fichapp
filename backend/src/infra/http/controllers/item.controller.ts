import { NextFunction, Request, Response } from "express";
import { BaseController } from "./base.controller";
import { NotFoundError } from "../../../errors/notFound.error";
import { Item, IItem } from "../../../domain/entities/item.model";
import ItemRepository from "../../../domain/repositories/item.repository";
import TenantConnection from "../../../domain/entities/tenantConnection.model";
import { ValidationError } from "sequelize";

export class ItemController {

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      // Log dos dados sem tenantConnection para evitar circular reference
      const dataToLog = { ...req.body };
      delete dataToLog.tenantConnection;
      console.log('[DEBUG ITEM CONTROLLER] Dados recebidos:', JSON.stringify(dataToLog, null, 2));

      if (req.body.tenantConnection == undefined) {
        throw new NotFoundError("Não foi definido tenant para uso.");
      }

      // Criação direta para evitar problemas com associações
      const tenantConnection = req.body.tenantConnection as TenantConnection;
      const ItemModel = tenantConnection.models!.get("Item");

      // Verifica se é um objeto com chaves numéricas (enviado pelo frontend)
      const keys = Object.keys(req.body).filter(key => key !== 'tenantConnection');
      const isObjectWithNumericKeys = keys.length > 0 && keys.every(key => !isNaN(Number(key)));

      if (isObjectWithNumericKeys) {
        console.log('[DEBUG ITEM CONTROLLER] Detectado formato de objeto com chaves numéricas');

        const items = [];
        for (const key of keys) {
          const itemData = req.body[key];
          console.log(`[DEBUG ITEM CONTROLLER] Processando item chave ${key}:`, itemData);

          // Cria o objeto com os dados corretos
          const dataToCreate = {
            codigo: itemData.codigo,
            descricao: itemData.descricao,
            tipoPergunta: itemData.tipoPergunta,
            obrigatoria: itemData.obrigatoria,
            outro: itemData.outro,
            sessao: itemData.sessao,
            formulario: itemData.formulario
          };

          console.log('[DEBUG ITEM CONTROLLER] Dados preparados para criação:', dataToCreate);

          try {
            const createdItem = await ItemModel.create(dataToCreate);
            console.log('[DEBUG ITEM CONTROLLER] Item criado:', createdItem.toJSON());
            items.push(createdItem);
          } catch (error) {
            console.error('[DEBUG ITEM CONTROLLER] Erro ao criar item:', error);
            throw error;
          }
        }

        res.status(201).json(items);
      } else if (Array.isArray(req.body)) {
        console.log('[DEBUG ITEM CONTROLLER] Processando array de itens');
        const results = [];

        for (const itemData of req.body) {
          const dataToCreate = {
            codigo: itemData.codigo,
            descricao: itemData.descricao,
            tipoPergunta: itemData.tipoPergunta,
            obrigatoria: itemData.obrigatoria,
            outro: itemData.outro,
            sessao: itemData.sessao,
            formulario: itemData.formulario
          };

          const result = await ItemModel.create(dataToCreate);
          results.push(result);
        }

        res.status(201).json(results);
      } else {
        // Item único
        console.log('[DEBUG ITEM CONTROLLER] Criando item único');
        const dataToCreate = {
          codigo: req.body.codigo,
          descricao: req.body.descricao,
          tipoPergunta: req.body.tipoPergunta,
          obrigatoria: req.body.obrigatoria,
          outro: req.body.outro,
          sessao: req.body.sessao,
          formulario: req.body.formulario
        };

        const result = await ItemModel.create(dataToCreate);
        res.status(201).json(result);
      }
    } catch (error) {
      if (error instanceof ValidationError) {
        const validationMessages = error.errors.map(err => err.message);
        return res.status(400).json({
          error: "Erro de validação",
          details: validationMessages
        });
      }
      next(error);
    }
  }

  async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      if (req.body.tenantConnection == undefined) {
        throw new NotFoundError("Não foi definido tenant para uso.");
      }
      const itemRepository: ItemRepository = new ItemRepository(req.body.tenantConnection as TenantConnection);
      const baseController: BaseController<IItem, Item> = new BaseController(itemRepository, "item");

      baseController.findAll(req, res, next);
    } catch (error) {
      next(error);
    }
  }

  async findById(req: Request, res: Response, next: NextFunction) {
    try {
      if (req.body.tenantConnection == undefined) {
        throw new NotFoundError("Não foi definido tenant para uso.");
      }
      const itemRepository: ItemRepository = new ItemRepository(req.body.tenantConnection as TenantConnection);
      const baseController: BaseController<IItem, Item> = new BaseController(itemRepository, "item");

      baseController.findById(req, res, next);
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    console.log("==== ITEM CONTROLLER UPDATE INICIADO ====");
    try {
      const tenantConnection = req.body.tenantConnection as TenantConnection;
      if (!tenantConnection) throw new NotFoundError("Não foi definido tenant para uso.");

      const ItemModel = tenantConnection.models!.get("Item");
      const AlternativaModel = tenantConnection.models!.get("Alternativa");

      const { id, alternativas, ...itemData } = req.body;

      // 1️⃣ Atualiza o item principal
      const item = await ItemModel.findByPk(id);
      if (!item) return res.status(404).json({ error: "Item não encontrado" });

      await item.update(itemData);

      // 2️⃣ Se houver alternativas no body, sincroniza
      if (Array.isArray(alternativas)) {
        console.log("[DEBUG ITEM UPDATE] Sincronizando alternativas...");

        const existingAlternativas = await AlternativaModel.findAll({
          where: { itemId: id },
        });

        const existingIds = existingAlternativas.map((a: any) => a.id);
        const receivedIds = alternativas.filter(a => a.id).map(a => a.id);

        // 3️⃣ Remove alternativas que não vieram do frontend
        const idsToDelete = existingIds.filter((id: any) => !receivedIds.includes(id));
        if (idsToDelete.length > 0) {
          await AlternativaModel.destroy({ where: { id: idsToDelete } });
          console.log("[DEBUG ITEM UPDATE] Alternativas removidas:", idsToDelete);
        }

        // 4️⃣ Atualiza existentes e cria novas válidas
        for (const alt of alternativas) {
          // Ignora completamente alternativas inválidas/nulas
          const isValidAlt =
            alt &&
            (alt.descricao?.trim()?.length > 0 || alt.correta !== undefined);

          if (!isValidAlt) {
            console.log("[DEBUG ITEM UPDATE] Alternativa ignorada (vazia ou inválida):", alt);
            continue;
          }

          if (alt.id) {
            // Atualiza existente
            await AlternativaModel.update(
              {
                descricao: alt.descricao,
                correta: alt.correta,
                itemId: id,
              },
              { where: { id: alt.id } }
            );
          } else {
            // Só cria se tiver descrição ou campo correto definido
            await AlternativaModel.create({
              descricao: alt.descricao?.trim() || null,
              correta: alt.correta ?? false,
              itemId: id,
            });
          }
        }
      }

      const updated = await ItemModel.findByPk(id, {
        include: ["ALIASalternativaALIASitemALIAS"],
      });
      res.status(200).json(updated);
    } catch (error) {
      console.error("[ITEM UPDATE ERROR]", error);
      next(error);
    }
  }


  async getCount(req: Request, res: Response, next: NextFunction) {
    try {
      if (req.body.tenantConnection == undefined) {
        throw new NotFoundError("Não foi definido tenant para uso.");
      }
      const itemRepository: ItemRepository = new ItemRepository(req.body.tenantConnection as TenantConnection);
      const baseController: BaseController<IItem, Item> = new BaseController(itemRepository, "item");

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
      const itemRepository: ItemRepository = new ItemRepository(req.body.tenantConnection as TenantConnection);
      const baseController: BaseController<IItem, Item> = new BaseController(itemRepository, "item");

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
      const itemRepository: ItemRepository = new ItemRepository(req.body.tenantConnection as TenantConnection);
      const baseController: BaseController<IItem, Item> = new BaseController(itemRepository, "item");

      baseController.findCustom(req, res, next);
    } catch (error) {
      next(error);
    }
  }

}
