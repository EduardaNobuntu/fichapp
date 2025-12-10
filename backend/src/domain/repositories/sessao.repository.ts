import { createDbAdapter } from "../../infra/database/createDb.adapter";
import { IDatabaseAdapter } from "../../infra/database/IDatabase.adapter";
import TenantConnection from "../entities/tenantConnection.model";
import BaseRepository from "./base.repository";
import { ISessao, Sessao } from "../entities/sessao.model"; 

export default class SessaoRepository extends BaseRepository<ISessao, Sessao>{ 

  constructor(tenantConnection: TenantConnection){ 
    const _adapter : IDatabaseAdapter<ISessao, Sessao> = createDbAdapter<ISessao, Sessao>(tenantConnection.models!.get("Sessao"), tenantConnection.databaseType, tenantConnection.connection, Sessao.fromJson);
    super(_adapter, tenantConnection); 
  } 

}
