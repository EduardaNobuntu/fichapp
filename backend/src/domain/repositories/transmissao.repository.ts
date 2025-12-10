import { createDbAdapter } from "../../infra/database/createDb.adapter";
import { IDatabaseAdapter } from "../../infra/database/IDatabase.adapter";
import TenantConnection from "../entities/tenantConnection.model";
import BaseRepository from "./base.repository";
import { ITransmissao, Transmissao } from "../entities/transmissao.model"; 

export default class TransmissaoRepository extends BaseRepository<ITransmissao, Transmissao>{ 

  constructor(tenantConnection: TenantConnection){ 
    const _adapter : IDatabaseAdapter<ITransmissao, Transmissao> = createDbAdapter<ITransmissao, Transmissao>(tenantConnection.models!.get("Transmissao"), tenantConnection.databaseType, tenantConnection.connection, Transmissao.fromJson);
    super(_adapter, tenantConnection); 
  } 

}
