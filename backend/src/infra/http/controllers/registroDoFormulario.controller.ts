import { NextFunction, Request, Response } from "express";
import { BaseController } from "./base.controller";
import { NotFoundError } from "../../../errors/notFound.error";
import { RegistroDoFormulario, IRegistroDoFormulario } from "../../../domain/entities/registroDoFormulario.model";
import RegistroDoFormularioRepository from "../../../domain/repositories/registroDoFormulario.repository";
import TenantConnection from "../../../domain/entities/tenantConnection.model";

export class RegistroDoFormularioController {

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      if (req.body.tenantConnection == undefined) {
        throw new NotFoundError("Não foi definido tenant para uso.");
      }
      console.log("🌐 [RegistroDoFormularioController.create] Iniciando criação de registro do formulário")
      console.log("🌐 [RegistroDoFormularioController.create] Dados recebidos:", req.body);
      // Tentar remover a constraint de chave estrangeira se ela existir
      try {
        const tenantConnection = req.body.tenantConnection as TenantConnection;
        const sequelize = tenantConnection.connection;
        
        if (sequelize && typeof (sequelize as any).query === 'function') {
          
          // Remover a constraint se ela existir
          await (sequelize as any).query(
            `ALTER TABLE "registrosDoFormularios" DROP CONSTRAINT IF EXISTS "registrosDoFormularios_usuario_fkey"`,
            { type: (sequelize as any).QueryTypes?.RAW || 'RAW' }
          );
          
        }
      } catch (constraintError: any) {
        console.log("⚠️ Erro ao remover constraint (pode ser normal):", constraintError?.message || constraintError);
      }

      const registroDoFormularioRepository: RegistroDoFormularioRepository = new RegistroDoFormularioRepository(req.body.tenantConnection as TenantConnection);
      const baseController: BaseController<IRegistroDoFormulario, RegistroDoFormulario> = new BaseController(registroDoFormularioRepository, "registroDoFormulario");
      baseController.create(req, res, next);
    } catch (error) {
      console.error("❌ Erro no controller create:", error);
      next(error);
    }
  }

  async findAll(req: Request, res: Response, next: NextFunction) {
    try {
      console.log('[RegistroDoFormularioController.findAll] Iniciando findAll');
      console.log('[RegistroDoFormularioController.findAll] Headers:', req.headers);
      console.log('[RegistroDoFormularioController.findAll] Body:', req.body);
      if (req.body.tenantConnection == undefined) {
        console.error('[RegistroDoFormularioController.findAll] tenantConnection não definido!');
        throw new NotFoundError("Não foi definido tenant para uso.");
      }
      const registroDoFormularioRepository: RegistroDoFormularioRepository = new RegistroDoFormularioRepository(req.body.tenantConnection as TenantConnection);
      const baseController: BaseController<IRegistroDoFormulario, RegistroDoFormulario> = new BaseController(registroDoFormularioRepository, "registroDoFormulario");
      console.log('[RegistroDoFormularioController.findAll] Chamando baseController.findAll');
      try {
        baseController.findAll(req, res, next);
      } catch (repoError) {
        console.error('[RegistroDoFormularioController.findAll] Erro no repository:', repoError);
        let errorMsg = repoError;
        if (repoError && typeof repoError === 'object' && 'message' in repoError) {
          errorMsg = (repoError as any).message;
        }
        return res.status(500).json({
          message: 'Erro ao buscar registros do formulário',
          error: errorMsg
        });
      }
    } catch (error) {
      console.error('[RegistroDoFormularioController.findAll] Erro:', error);
      let errorMsg = error;
      if (error && typeof error === 'object' && 'message' in error) {
        errorMsg = (error as any).message;
      }
      return res.status(500).json({
        message: 'Erro interno ao buscar registros do formulário',
        error: errorMsg
      });
    }
  }

  async findById(req: Request, res: Response, next: NextFunction) {
    try {
      if (req.body.tenantConnection == undefined) {
        throw new NotFoundError("Não foi definido tenant para uso.");
      }
      const registroDoFormularioRepository: RegistroDoFormularioRepository = new RegistroDoFormularioRepository(req.body.tenantConnection as TenantConnection);
      const baseController: BaseController<IRegistroDoFormulario, RegistroDoFormulario> = new BaseController(registroDoFormularioRepository, "registroDoFormulario");

      baseController.findById(req, res, next);
    } catch (error) {
      next(error);
    }
  }

async update(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.body.tenantConnection) {
      throw new NotFoundError("Não foi definido tenant para uso.");
    }

    const registroDoFormularioRepository = new RegistroDoFormularioRepository(
      req.body.tenantConnection as TenantConnection
    );

    const id = Number(req.params.id);
    const newValues: any = { ...req.body };

    // Campos de auditoria
    newValues.wasEdited = true;
    newValues.editedBy =
      req.body.userId || req.body.user?.id || req.headers['user-id'] || 'system';
    newValues.editedAt = new Date();

    // Remove campos que não devem ir para o banco
    delete newValues.tenantConnection;
    delete newValues.user;
    delete newValues.userId;

    // Função auxiliar para conversão de tipos
    const normalizeValue = (value: any) => {
      if (value === undefined || value === null) return null;

      // Se for objeto com id, retorna id
      if (typeof value === 'object' && 'id' in value) return Number(value.id);

      // Se for array, converte para string
      if (Array.isArray(value)) return value.join(', ');

      // Se for Date, converte para ISO string
      if (value instanceof Date) return value.toISOString();

      // Se for objeto genérico, converte para JSON string
      if (typeof value === 'object') return JSON.stringify(value);

      // Senão, retorna valor direto
      return value;
    };

    // Aplica normalização a todos os campos
    for (const key of Object.keys(newValues)) {
      newValues[key] = normalizeValue(newValues[key]);
    }

    console.log('=== PAYLOAD FINAL PARA UPDATE ===', newValues);

    const data = await registroDoFormularioRepository.update(id, newValues);

    if (!data) {
      return res
        .status(404)
        .send({ message: `O registro do formulário com id ${id} não foi encontrado!` });
    }

    return res.status(200).send(data);
  } catch (error: any) {
    console.error('Erro no update do registroDoFormulario:', error?.message || error);
    next(error);
  }
}



  async getCount(req: Request, res: Response, next: NextFunction) {
    try {
      if (req.body.tenantConnection == undefined) {
        throw new NotFoundError("Não foi definido tenant para uso.");
      }
      const registroDoFormularioRepository: RegistroDoFormularioRepository = new RegistroDoFormularioRepository(req.body.tenantConnection as TenantConnection);
      const baseController: BaseController<IRegistroDoFormulario, RegistroDoFormulario> = new BaseController(registroDoFormularioRepository, "registroDoFormulario");

      baseController.getCount(req, res, next);
    } catch (error) {
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    console.log("🌐 [RegistroDoFormularioController.delete] Iniciando deleção de registro do formulário");
    try {
      if (req.body.tenantConnection == undefined) {
        throw new NotFoundError("Não foi definido tenant para uso.");
      }
      const registroDoFormularioRepository: RegistroDoFormularioRepository = new RegistroDoFormularioRepository(req.body.tenantConnection as TenantConnection);
      const baseController: BaseController<IRegistroDoFormulario, RegistroDoFormulario> = new BaseController(registroDoFormularioRepository, "registroDoFormulario");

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
      const registroDoFormularioRepository: RegistroDoFormularioRepository = new RegistroDoFormularioRepository(req.body.tenantConnection as TenantConnection);
      const baseController: BaseController<IRegistroDoFormulario, RegistroDoFormulario> = new BaseController(registroDoFormularioRepository, "registroDoFormulario");

      baseController.findCustom(req, res, next);
    } catch (error) {
      next(error);
    }
  }

  async findByUsuario(req: Request, res: Response, next: NextFunction) {
    try {
      if (req.body.tenantConnection == undefined) {
        throw new NotFoundError("Não foi definido tenant para uso.");
      }
      const registroDoFormularioRepository = new RegistroDoFormularioRepository(req.body.tenantConnection as TenantConnection);
      const usuario = Number(req.params.usuario);
      const registros = await registroDoFormularioRepository.findByUsuario(usuario);
      console.log("Registros encontrados:", registros);
      res.status(200).json(registros);
    } catch (error) {
      next(error);
    }
  }

  async findByUsuarioAndItemFormulario(req: Request, res: Response, next: NextFunction) {
  try {
      if (req.body.tenantConnection == undefined) {
        throw new NotFoundError("Não foi definido tenant para uso.");
      }
      const registroDoFormularioRepository: RegistroDoFormularioRepository = new RegistroDoFormularioRepository(req.body.tenantConnection as TenantConnection);
      const baseController: BaseController<IRegistroDoFormulario, RegistroDoFormulario> = new BaseController(registroDoFormularioRepository, "registroDoFormulario");

      const usuario = Number(req.params.usuario);
      const itemFormularioID = Number(req.params.itemFormularioID);
      const result = await registroDoFormularioRepository.findByUsuarioAndItem(usuario, itemFormularioID);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
   }  
}
