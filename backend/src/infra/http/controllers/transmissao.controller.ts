import { NextFunction, Request, Response } from "express";
import { BaseController } from "./base.controller";
import { NotFoundError } from "../../../errors/notFound.error";
import { Transmissao, ITransmissao } from "../../../domain/entities/transmissao.model"; 
import TransmissaoRepository from "../../../domain/repositories/transmissao.repository";
import TenantConnection from "../../../domain/entities/tenantConnection.model";
import { ValidationError } from "sequelize";

export class TransmissaoController { 

  async create(req: Request, res: Response, next: NextFunction) {  
    try { 
      // Log dos dados sem tenantConnection para evitar circular reference
      const dataToLog = { ...req.body };
      delete dataToLog.tenantConnection;
      console.log('[DEBUG TRANSMISSAO CONTROLLER] Dados recebidos:', JSON.stringify(dataToLog, null, 2));
      
      if (req.body.tenantConnection == undefined) { 
        throw new NotFoundError("Não foi definido tenant para uso.");
      }

      // Criação direta para evitar problemas com associações
      const tenantConnection = req.body.tenantConnection as TenantConnection;
      const TransmissaoModel = tenantConnection.models!.get("Transmissao");
      
      // Verifica se é um objeto com chaves numéricas (enviado pelo frontend)
      const keys = Object.keys(req.body).filter(key => key !== 'tenantConnection');
      const isObjectWithNumericKeys = keys.length > 0 && keys.every(key => !isNaN(Number(key)));

      if (isObjectWithNumericKeys) {
        console.log('[DEBUG TRANSMISSAO CONTROLLER] Detectado formato de objeto com chaves numéricas');
        
        const transmissoes = [];
        for (const key of keys) {
          const transmissaoData = req.body[key];
          console.log(`[DEBUG TRANSMISSAO CONTROLLER] Processando transmissão chave ${key}:`, transmissaoData);
          
          // Cria o objeto com os dados corretos
          const dataToCreate = {
            nome: transmissaoData.nome,
            assunto: transmissaoData.assunto,
            mensagem: transmissaoData.mensagem,
            emailRemetente: transmissaoData.emailRemetente,
            emailSenha: transmissaoData.emailSenha,
            Formulario: transmissaoData.Formulario || transmissaoData.formulario
          };
          
          console.log('[DEBUG TRANSMISSAO CONTROLLER] Dados preparados para criação:', dataToCreate);
          
          try {
            const createdTransmissao = await TransmissaoModel.create(dataToCreate);
            console.log('[DEBUG TRANSMISSAO CONTROLLER] Transmissão criada:', createdTransmissao.toJSON());
            transmissoes.push(createdTransmissao);
          } catch (error) {
            console.error('[DEBUG TRANSMISSAO CONTROLLER] Erro ao criar transmissão:', error);
            throw error;
          }
        }
        
        res.status(201).json(transmissoes);
      } else if (Array.isArray(req.body)) {
        console.log('[DEBUG TRANSMISSAO CONTROLLER] Processando array de transmissões');
        const results = [];
        
        for (const transmissaoData of req.body) {
          const dataToCreate = {
            nome: transmissaoData.nome,
            assunto: transmissaoData.assunto,
            mensagem: transmissaoData.mensagem,
            emailRemetente: transmissaoData.emailRemetente,
            emailSenha: transmissaoData.emailSenha,
            Formulario: transmissaoData.Formulario || transmissaoData.formulario
          };
          
          console.log('[DEBUG TRANSMISSAO CONTROLLER] Criando transmissão do array:', dataToCreate);
          const result = await TransmissaoModel.create(dataToCreate);
          console.log('[DEBUG TRANSMISSAO CONTROLLER] Transmissão criada:', result.toJSON());
          results.push(result);
        }
        
        res.status(201).json(results);
      } else {
        // Transmissão única
        console.log('[DEBUG TRANSMISSAO CONTROLLER] Criando transmissão única');
        const dataToCreate = {
          nome: req.body.nome,
          assunto: req.body.assunto,
          mensagem: req.body.mensagem,
          emailRemetente: req.body.emailRemetente,
          emailSenha: req.body.emailSenha,
          Formulario: req.body.Formulario || req.body.formulario
        };
        
        console.log('[DEBUG TRANSMISSAO CONTROLLER] Dados para transmissão única:', dataToCreate);
        const result = await TransmissaoModel.create(dataToCreate);
        console.log('[DEBUG TRANSMISSAO CONTROLLER] Transmissão única criada:', result.toJSON());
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
      console.error('[DEBUG TRANSMISSAO CONTROLLER] Erro geral:', error);
      next(error);
    } 
  } 

  async findAll(req: Request, res: Response, next: NextFunction){ 
    try { 
      if (req.body.tenantConnection == undefined) { 
        throw new NotFoundError("Não foi definido tenant para uso.");
      } 
    const  transmissaoRepository : TransmissaoRepository = new TransmissaoRepository(req.body.tenantConnection as TenantConnection);
    const baseController : BaseController<ITransmissao, Transmissao> = new BaseController(transmissaoRepository,  "transmissao"); 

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
    const  transmissaoRepository : TransmissaoRepository = new TransmissaoRepository(req.body.tenantConnection as TenantConnection);
    const baseController : BaseController<ITransmissao, Transmissao> = new BaseController(transmissaoRepository,  "transmissao"); 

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
    const  transmissaoRepository : TransmissaoRepository = new TransmissaoRepository(req.body.tenantConnection as TenantConnection);
    const baseController : BaseController<ITransmissao, Transmissao> = new BaseController(transmissaoRepository,  "transmissao"); 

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
    const  transmissaoRepository : TransmissaoRepository = new TransmissaoRepository(req.body.tenantConnection as TenantConnection);
    const baseController : BaseController<ITransmissao, Transmissao> = new BaseController(transmissaoRepository,  "transmissao"); 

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
    const  transmissaoRepository : TransmissaoRepository = new TransmissaoRepository(req.body.tenantConnection as TenantConnection);
    const baseController : BaseController<ITransmissao, Transmissao> = new BaseController(transmissaoRepository,  "transmissao"); 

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
    const  transmissaoRepository : TransmissaoRepository = new TransmissaoRepository(req.body.tenantConnection as TenantConnection);
    const baseController : BaseController<ITransmissao, Transmissao> = new BaseController(transmissaoRepository,  "transmissao"); 

      baseController.findCustom(req, res, next); 
    } catch (error) { 
      next(error);
    } 
  } 

}
