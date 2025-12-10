import { Sequelize, DataTypes } from "sequelize";

export default function defineModel(sequelize: Sequelize) {
  const schema = sequelize.define('contato', {
    nome: {
      type: DataTypes.STRING(255),
      validate: {
        len: {
          args: [0, 255],
          msg: "O campo deve ter entre 0 e 255 caracteres."
        }
      },
      field: 'nome',
    },
    email: {
      type: DataTypes.STRING(255),
      validate: {
        len: {
          args: [0, 255],
          msg: "O campo deve ter entre 0 e 255 caracteres."
        }
      },
      field: 'email',
    },
    telefone: {
      type: DataTypes.STRING(20),
      validate: {
        len: {
          args: [0, 20],
          msg: "O campo deve ter entre 0 e 20 caracteres."
        }
      },
      field: 'telefone',
    },
    Formulario: {
      type: DataTypes.INTEGER,
      field: 'Formulario',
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
