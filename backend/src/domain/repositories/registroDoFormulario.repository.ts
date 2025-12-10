import { createDbAdapter } from "../../infra/database/createDb.adapter";
import { IDatabaseAdapter } from "../../infra/database/IDatabase.adapter";
import TenantConnection from "../entities/tenantConnection.model";
import BaseRepository from "./base.repository";
import { IRegistroDoFormulario, RegistroDoFormulario } from "../entities/registroDoFormulario.model";

export default class RegistroDoFormularioRepository extends BaseRepository<IRegistroDoFormulario, RegistroDoFormulario> {



  constructor(tenantConnection: TenantConnection) {
    const _adapter: IDatabaseAdapter<IRegistroDoFormulario, RegistroDoFormulario> = createDbAdapter<IRegistroDoFormulario, RegistroDoFormulario>(tenantConnection.models!.get("RegistroDoFormulario"), tenantConnection.databaseType, tenantConnection.connection, RegistroDoFormulario.fromJson);
    super(_adapter, tenantConnection);
  }

  async findByUsuario(usuarioID: number): Promise<RegistroDoFormulario[]> {
    // Retorna todos os registros, sem filtrar por usuarioID
    return await this.findAll(1000, 0);
  }

  async findByUsuarioAndItem(usuarioID: number, itemFormularioID: number): Promise<RegistroDoFormulario[]> {
    // Retorna todos os registros do item, sem filtrar por usuarioID
    const all = await this.findAll(1000, 0);
    return all.filter(item => String(item.itemDoFormulario) === String(itemFormularioID));
  }

}
