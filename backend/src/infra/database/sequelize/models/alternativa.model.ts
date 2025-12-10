import { Sequelize, DataTypes } from "sequelize"; 

export default function defineModel(sequelize: Sequelize){ 
  const schema = sequelize.define('alternativa', { 
      codigoAlternativa: {
      type: DataTypes.INTEGER , 
      field: 'codigoAlternativa', 
    }, 
      descricaoAlternativa: {
      type: DataTypes.STRING(255) , 
        validate: { 
          len: { 
            args: [0,255],  
            msg: "O campo deve ter entre 0 e 255 caracteres." 
          } 
        },
      field: 'descricaoAlternativa', 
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
