import { Sequelize, DataTypes } from "sequelize";

export default function defineModel(sequelize: Sequelize) {
  const schema = sequelize.define('formulario', {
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
    ativo: {
      type: DataTypes.BOOLEAN,
      field: 'ativo',
    },
    descricao: {
      type: DataTypes.STRING(255),
      validate: {
        len: {
          args: [0, 255],
          msg: "O campo deve ter entre 0 e 255 caracteres."
        }
      },
      field: 'descricao',
    },
    dataHoraInicio: {
      type: DataTypes.DATE,
      field: 'dataHoraInicio',
    },
    dataHoraFinal: {
      type: DataTypes.DATE,
      field: 'dataHoraFinal',
    },
    numRespostaRelatorio: {
      type: DataTypes.INTEGER,
      field: 'numRespostaRelatorio',
    },
    alternarEmSessoes: {
      type: DataTypes.BOOLEAN,
      field: 'alternarEmSessoes',
    },
    corpoDoEmail: {
      type: DataTypes.TEXT('long'), // aceita HTML gigante
      field: 'corpoDoEmail',
    },
    assuntoEmail:{
      type: DataTypes.STRING(255),
      validate: {
        len: {
          args: [0, 255],
          msg: "O campo deve ter entre 0 e 255 caracteres."
        }
      },
      field: 'assuntoEmail',
    }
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
