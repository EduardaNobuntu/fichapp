import { createDbAdapter } from "../../infra/database/createDb.adapter";
import { IDatabaseAdapter } from "../../infra/database/IDatabase.adapter";
import TenantConnection from "../entities/tenantConnection.model";
import BaseRepository from "./base.repository";
import { IAlternativa, Alternativa } from "../entities/alternativa.model"; 

export default class AlternativaRepository extends BaseRepository<IAlternativa, Alternativa>{ 

  constructor(tenantConnection: TenantConnection){ 
    const _adapter : IDatabaseAdapter<IAlternativa, Alternativa> = createDbAdapter<IAlternativa, Alternativa>(tenantConnection.models!.get("Alternativa"), tenantConnection.databaseType, tenantConnection.connection, Alternativa.fromJson);
    super(_adapter, tenantConnection); 
  } 

}
