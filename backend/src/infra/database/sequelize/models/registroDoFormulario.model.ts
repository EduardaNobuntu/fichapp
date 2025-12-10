import { Sequelize, DataTypes } from "sequelize";

export default function defineModel(sequelize: Sequelize) {
  const schema = sequelize.define('registrosDoFormulario', {
    detalhesDoRegistro: {
      type: DataTypes.STRING(255),
      validate: {
        len: {
          args: [0, 255],
          msg: "O campo deve ter entre 0 e 255 caracteres."
        }
      },
      field: 'detalhesDoRegistro',
    },
       itemDoFormulario: {
      type: DataTypes.STRING,
      field: 'itemDoFormulario',
    },
    dataDeRegistro: {
      type: DataTypes.DATE,
      field: 'dataDeRegistro',
    },
    registroByLink: {
      type: DataTypes.STRING(255),
      validate: {
        len: {
          args: [0, 255],
          msg: "O campo deve ter entre 0 e 255 caracteres."
        }
      },
      field: 'registroByLink',
    },
    wasEdited: {
      type: DataTypes.BOOLEAN,
      field: 'wasEdited',
    },
    editedBy: {
      type: DataTypes.STRING(255),
      validate: {
        len: {
          args: [0, 255],
          msg: "O campo deve ter entre 0 e 255 caracteres."
        }
      },
      field: 'editedBy',
    },
    editedAt: {
      type: DataTypes.STRING(255),
      validate: {
        len: {
          args: [0, 255],
          msg: "O campo deve ter entre 0 e 255 caracteres."
        }
      },
      field: 'editedAt',
    },
  });

  schema.prototype.toJSON = function () {
    const values = Object.assign({}, this.get());

    values.id = values.id;
    delete values._id;
    delete values.__v;
    return values;
  };

  return schema;
};
