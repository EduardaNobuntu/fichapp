import { NextFunction, Request, Response } from "express";
import { BaseController } from "./base.controller";
import { NotFoundError } from "../../../errors/notFound.error";
import { Contato, IContato } from "../../../domain/entities/contato.model"; 
import ContatoRepository from "../../../domain/repositories/contato.repository";
import TenantConnection from "../../../domain/entities/tenantConnection.model";
import { ValidationError } from "sequelize";

export class ContatoController { 

  async create(req: Request, res: Response, next: NextFunction) {  
    try { 
      console.log('==== CONTATO CONTROLLER CREATE INICIADO ====');
      console.log('Headers do contato:', JSON.stringify(req.headers, null, 2));
      console.log('Params do contato:', JSON.stringify(req.params, null, 2));
      console.log('Query do contato:', JSON.stringify(req.query, null, 2));
      console.log('Body do contato:', JSON.stringify(req.body, null, 2));
      console.log('==== FIM DOS DADOS DE REQUEST ====');

      if (req.body.tenantConnection == undefined) { 
        console.log('[ERRO CONTATO] Tenant connection não definida!');
        throw new NotFoundError("Não foi definido tenant para uso.");
      } 

      console.log('[DEBUG CONTATO] Tenant connection definida, criando repository...');
    const  contatoRepository : ContatoRepository = new ContatoRepository(req.body.tenantConnection as TenantConnection);
    const baseController : BaseController<IContato, Contato> = new BaseController(contatoRepository,  "contato"); 

      console.log('[DEBUG CONTATO] Repository e baseController criados, chamando create...');
    baseController.create(req, res, next); 
    } catch (error) { 
      console.log('[ERRO CONTATO CREATE] Erro capturado:', error);
      console.log('[ERRO CONTATO CREATE] Tipo do erro:', typeof error);
      console.log('[ERRO CONTATO CREATE] Stack trace:', (error as Error)?.stack);
      
      if (error instanceof ValidationError) { 
        console.log('[ERRO CONTATO CREATE] Erro de validação detectado');
        const validationMessages = error.errors.map(err => err.message);  
        console.log('[ERRO CONTATO CREATE] Mensagens de validação:', validationMessages);
        return res.status(400).json({ 
          error: "Erro de validação", 
          details: validationMessages  
        }); 
      } 
      console.log('[ERRO CONTATO CREATE] Repassando erro para next()');
      next(error);
    } 
  } 

  async findAll(req: Request, res: Response, next: NextFunction){ 
    try { 
      console.log('[ContatoController.findAll] Iniciando findAll');
      console.log('[ContatoController.findAll] Headers:', JSON.stringify(req.headers, null, 2));
      console.log('[ContatoController.findAll] Body:', JSON.stringify(req.body, null, 2));
      
      if (req.body.tenantConnection == undefined) { 
        console.log('[ContatoController.findAll] ERRO: Tenant connection não definida');
        throw new NotFoundError("Não foi definido tenant para uso.");
      } 
      
      console.log('[ContatoController.findAll] Criando repository e baseController');
    const  contatoRepository : ContatoRepository = new ContatoRepository(req.body.tenantConnection as TenantConnection);
    const baseController : BaseController<IContato, Contato> = new BaseController(contatoRepository,  "contato"); 

      console.log('[ContatoController.findAll] Chamando baseController.findAll');
    baseController.findAll(req, res, next); 
    } catch (error) { 
      console.log('[ERRO ContatoController.findAll] Erro capturado:', error);
      console.log('[ERRO ContatoController.findAll] Stack trace:', (error as Error)?.stack);
      next(error);
    } 
  } 

  async findById(req: Request, res: Response, next: NextFunction){ 
    try { 
      if (req.body.tenantConnection == undefined) { 
        throw new NotFoundError("Não foi definido tenant para uso.");
      } 
    const  contatoRepository : ContatoRepository = new ContatoRepository(req.body.tenantConnection as TenantConnection);
    const baseController : BaseController<IContato, Contato> = new BaseController(contatoRepository,  "contato"); 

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
    const  contatoRepository : ContatoRepository = new ContatoRepository(req.body.tenantConnection as TenantConnection);
    const baseController : BaseController<IContato, Contato> = new BaseController(contatoRepository,  "contato"); 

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
    const  contatoRepository : ContatoRepository = new ContatoRepository(req.body.tenantConnection as TenantConnection);
    const baseController : BaseController<IContato, Contato> = new BaseController(contatoRepository,  "contato"); 

    baseController.getCount(req, res, next); 
    } catch (error) { 
      next(error);
    } 
  } 

  async delete(req: Request, res: Response, next: NextFunction){ 
    console.log("entrou")
    try { 
      if (req.body.tenantConnection == undefined) { 
        throw new NotFoundError("Não foi definido tenant para uso.");
      } 
    const  contatoRepository : ContatoRepository = new ContatoRepository(req.body.tenantConnection as TenantConnection);
    const baseController : BaseController<IContato, Contato> = new BaseController(contatoRepository,  "contato"); 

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
    const  contatoRepository : ContatoRepository = new ContatoRepository(req.body.tenantConnection as TenantConnection);
    const baseController : BaseController<IContato, Contato> = new BaseController(contatoRepository,  "contato"); 

      baseController.findCustom(req, res, next); 
    } catch (error) { 
      next(error);
    } 
  } 

async enviarEmailsContatos(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.body.tenantConnection) {
      throw new NotFoundError("Não foi definido tenant para uso.");
    }

    const contatoRepository = new ContatoRepository(req.body.tenantConnection as TenantConnection);

    const { formularioID, contato } = req.body;
    console.log(`[ContatoController.enviarEmailsContatos] Enviando e-mail para formulário ID: ${formularioID}`, contato);

    await contatoRepository.enviarEmails(formularioID, contato);

    res.status(200).json({ message: `E-mail enviado para ${contato.email} do formulário ${formularioID}.` });
  } catch (error) {
    next(error);
  }
}


}
