import { NextFunction, Request, Response } from "express";
import { BaseController } from "./base.controller";
import { NotFoundError } from "../../../errors/notFound.error";
import { Sessao, ISessao } from "../../../domain/entities/sessao.model"; 
import SessaoRepository from "../../../domain/repositories/sessao.repository";
import TenantConnection from "../../../domain/entities/tenantConnection.model";
import { ValidationError } from "sequelize";

export class SessaoController { 

  async create(req: Request, res: Response, next: NextFunction) {  
    try { 
      // Log dos dados sem tenantConnection para evitar circular reference
      const dataToLog = { ...req.body };
      delete dataToLog.tenantConnection;
      
      if (req.body.tenantConnection == undefined) { 
        throw new NotFoundError("Não foi definido tenant para uso.");
      }

      // Criação direta para evitar problemas com associações
      const tenantConnection = req.body.tenantConnection as TenantConnection;
      const SessaoModel = tenantConnection.models!.get("Sessao");
      
      // Processa o array de sessões
      if (Array.isArray(req.body)) {
        const results = [];
        
        for (const sessaoData of req.body) {
          const result = await SessaoModel.create(sessaoData);
          results.push(result);
        }
        
        res.status(201).json(results);
      } else if (req.body && typeof req.body === 'object') {
        // Verifica se é um objeto com chaves numéricas (enviado pelo frontend)
        const keys = Object.keys(req.body).filter(key => key !== 'tenantConnection');
        if (keys.length > 0 && keys.every(key => !isNaN(Number(key)))) {
          const results = [];
          
          for (const key of keys) {
            const sessaoData = req.body[key];        
            // Cria com dados limpos
            const cleanData = {
              codigoSessao: sessaoData.codigoSessao,
              tituloSessao: sessaoData.tituloSessao,
              ordemSessao: sessaoData.ordemSessao,
              Formulario: sessaoData.Formulario
            };
            
            // Verifica se a sessão já existe antes de criar
            const existingSessao = await SessaoModel.findOne({
              where: {
                codigoSessao: cleanData.codigoSessao,
                Formulario: cleanData.Formulario
              }
            });
            
            let result;
            if (existingSessao) {
              result = existingSessao;
            } else {
              result = await SessaoModel.create(cleanData);
            }
            
            results.push(result);
          }
          
          // Após criar todas as sessões, buscar e criar itens pendentes
          try {
            // Busca itens que foram criados sem sessão (sessao = null)
            const ItemModel = tenantConnection.models!.get("Item");
            if (results.length > 0) {
              const pendingItems = await ItemModel.findAll({
                where: {
                  sessao: null,
                  Formulario: results[0].Formulario
                }
              });
              
              
              // Associa todos os itens à primeira sessão por enquanto
              if (pendingItems.length > 0 && results.length > 0) {
                const firstSessionId = results[0].id;
                for (const item of pendingItems) {
                  await item.update({ sessao: firstSessionId });
                }
              }
            }
          } catch (error) {
            console.error('[DEBUG SESSAO CONTROLLER] Erro ao processar itens pendentes:', error);
            // Não falha a operação principal, apenas loga o erro
          }
          
          res.status(201).json(results);
        } else {
          // Sessão única
          const result = await SessaoModel.create(req.body);
          res.status(201).json(result);
        }
      } else {
        throw new Error('Dados inválidos recebidos');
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



  async findAll(req: Request, res: Response, next: NextFunction){ 
    try { 
      if (req.body.tenantConnection == undefined) { 
        throw new NotFoundError("Não foi definido tenant para uso.");
      } 
    const  sessaoRepository : SessaoRepository = new SessaoRepository(req.body.tenantConnection as TenantConnection);
    const baseController : BaseController<ISessao, Sessao> = new BaseController(sessaoRepository,  "sessao"); 

    baseController.findAll(req, res, next); 
    } catch (error) { 
      next(error);
    } 
  } 

  async findById(req: Request, res: Response, next: NextFunction){ 
    try { 
      if (req.body.tenantConnection == undefined) { 
        throw new NotFoundError("Não foi definido tenant para uso.");
      } 
    const  sessaoRepository : SessaoRepository = new SessaoRepository(req.body.tenantConnection as TenantConnection);
    const baseController : BaseController<ISessao, Sessao> = new BaseController(sessaoRepository,  "sessao"); 

    baseController.findById(req, res, next); 
    } catch (error) { 
      next(error);
    } 
  } 

  async update(req: Request, res: Response, next: NextFunction){ 
    try { 
      if (req.body.tenantConnection == undefined) { 
        throw new NotFoundError("Não foi definido tenant para uso.");
      } 
    const  sessaoRepository : SessaoRepository = new SessaoRepository(req.body.tenantConnection as TenantConnection);
    const baseController : BaseController<ISessao, Sessao> = new BaseController(sessaoRepository,  "sessao"); 

    baseController.update(req, res, next); 
    } catch (error) { 
      next(error);
    } 
  } 

  async getCount(req: Request, res: Response, next: NextFunction){ 
    try { 
      if (req.body.tenantConnection == undefined) { 
        throw new NotFoundError("Não foi definido tenant para uso.");
      } 
    const  sessaoRepository : SessaoRepository = new SessaoRepository(req.body.tenantConnection as TenantConnection);
    const baseController : BaseController<ISessao, Sessao> = new BaseController(sessaoRepository,  "sessao"); 

    baseController.getCount(req, res, next); 
    } catch (error) { 
      next(error);
    } 
  } 

  async delete(req: Request, res: Response, next: NextFunction){ 
    try { 
      if (req.body.tenantConnection == undefined) { 
        throw new NotFoundError("Não foi definido tenant para uso.");
      } 
    const  sessaoRepository : SessaoRepository = new SessaoRepository(req.body.tenantConnection as TenantConnection);
    const baseController : BaseController<ISessao, Sessao> = new BaseController(sessaoRepository,  "sessao"); 

    baseController.delete(req, res, next); 
    } catch (error) { 
      next(error);
    } 
  } 

  async customQuery(req: Request, res: Response, next: NextFunction){ 
    try { 
      if (req.body.tenantConnection == undefined) { 
        throw new NotFoundError("Não foi definido tenant para uso.");
      } 
    const  sessaoRepository : SessaoRepository = new SessaoRepository(req.body.tenantConnection as TenantConnection);
    const baseController : BaseController<ISessao, Sessao> = new BaseController(sessaoRepository,  "sessao"); 

      baseController.findCustom(req, res, next); 
    } catch (error) { 
      next(error);
    } 
  } 

}
