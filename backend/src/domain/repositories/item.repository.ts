import { createDbAdapter } from "../../infra/database/createDb.adapter";
import { IDatabaseAdapter } from "../../infra/database/IDatabase.adapter";
import TenantConnection from "../entities/tenantConnection.model";
import BaseRepository from "./base.repository";
import { IItem, Item } from "../entities/item.model"; 


export default class ItemRepository extends BaseRepository<IItem, Item>{
  constructor(tenantConnection: TenantConnection){
    const _adapter : IDatabaseAdapter<IItem, Item> = createDbAdapter<IItem, Item>(tenantConnection.models!.get("Item"), tenantConnection.databaseType, tenantConnection.connection, Item.fromJson);
    super(_adapter, tenantConnection);
  }

  // Sobrescreve o create para salvar alternativas associadas
  async create(data: any): Promise<any> {
    const itemModel = this.tenantConnection.models!.get("Item");
    const alternativaModel = this.tenantConnection.models!.get("Alternativa");
    if (!itemModel || !alternativaModel) throw new Error("Modelos não encontrados na tenantConnection");

    const alternativas = data.alternativa || [];
    const itemData = { ...data };
    delete itemData.alternativa;

    console.log('[ItemRepository][create] Dados recebidos:', JSON.stringify(itemData));
    console.log('[ItemRepository][create] Alternativas recebidas:', JSON.stringify(alternativas));
    console.log('[ItemRepository][create] sessao:', itemData.sessao, '| typeof:', typeof itemData.sessao);

    let itemInstance = await itemModel.findOne({ where: { codigo: itemData.codigo, tituloSessao: itemData.tituloSessao } });
    if (itemInstance) {
      console.log(`[ItemRepository][create] Item já existe (id=${itemInstance.id}). Removendo alternativas antigas...`);
      const delCount = await alternativaModel.destroy({ where: { Item: itemInstance.id } });
      console.log(`[ItemRepository][create] Alternativas removidas: ${delCount}`);
      await itemInstance.update(itemData);
      console.log('[ItemRepository][create] Item atualizado.');
    } else {
      console.log('[ItemRepository][create] Criando item com sessao:', itemData.sessao, '| typeof:', typeof itemData.sessao);
      itemInstance = await itemModel.create(itemData);
      console.log(`[ItemRepository][create] Novo item criado (id=${itemInstance.id}).`);
    }

    for (const alt of alternativas) {
      try {
        const altCreated = await alternativaModel.create({
          ...alt,
          Item: itemInstance.id
        });
        console.log(`[ItemRepository][create] Alternativa criada:`, JSON.stringify(altCreated.toJSON()));
      } catch (err) {
        console.error('[ItemRepository][create] Erro ao criar alternativa:', err, 'Dados:', alt);
      }
    }

    const itemComAlts = await itemModel.findByPk(itemInstance.id, {
      include: [{ model: alternativaModel, as: 'alternativa' }]
    });
    console.log('[ItemRepository][create] Item final salvo:', JSON.stringify(itemComAlts));
    return itemComAlts;
  }
}
