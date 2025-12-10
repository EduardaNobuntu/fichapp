import { Sequelize, DataTypes } from "sequelize"; 

export default function defineModel(sequelize: Sequelize){ 
  const schema = sequelize.define('item', { 
      codigo: {
      type: DataTypes.INTEGER , 
      field: 'codigo', 
    }, 
      descricao: {
      type: DataTypes.STRING(255) , 
        validate: { 
          len: { 
            args: [0,255],  
            msg: "O campo deve ter entre 0 e 255 caracteres." 
          } 
        },
      field: 'descricao', 
    }, 
      tipoPergunta: {
      type: DataTypes.STRING , 
      field: 'tipoPergunta', 
    }, 
      obrigatoria: {
      type: DataTypes.BOOLEAN , 
      field: 'obrigatoria', 
    }, 
      outro: {
      type: DataTypes.BOOLEAN , 
      field: 'outro', 
    }, 
  }); 

  schema.prototype.toJSON = function() { 
    const values = Object.assign({}, this.get()); 

    values.id = values.id; 
    delete values._id; 
    delete values.__v; 
    return values; 
  }; 

  return schema; 
};
