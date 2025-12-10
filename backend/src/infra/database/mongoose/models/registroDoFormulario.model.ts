import mongoose, { Connection } from "mongoose";
import { updateCounter } from "./counter.model";

export default function defineModel(mongooseConnection: Connection) {

  if (mongooseConnection.models.registroDoFormulario) {
    return mongooseConnection.models.registroDoFormulario;
  }

  var schema = new mongoose.Schema(
    {
      _id: {
        type: Number,
        required: false
      },
      formulario: { type: mongoose.Schema.Types.ObjectId, ref: 'formulario' },
      usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'contato' },
      itemDoFormulario: [{ type: mongoose.Schema.Types.String }],
      detalhesDoRegistro: {
        type: String,
        maxlength: 255,
        validate: {
          validator: function (value: string) {
            return value.length >= 1 && value.length <= 255;
          },
          message: "O campo deve ter no máximo 255 caracteres."
        }
      },
      dataDeRegistro: {
        type: Date,
      },
      registroByLink: {
        type: String,
        maxlength: 255,
        validate: {
          validator: function (value: string) {
            return value.length >= 1 && value.length <= 255;
          },
          message: "O campo deve ter no máximo 255 caracteres."
        }
      },
      wasEdited: {
        type: Boolean,
      },
      editedBy: {
        type: String,
        maxlength: 255,
        validate: {
          validator: function (value: string) {
            return value.length >= 1 && value.length <= 255;
          },
          message: "O campo deve ter no máximo 255 caracteres."
        }
      },
      editedAt: {
        type: String,
        maxlength: 255,
        validate: {
          validator: function (value: string) {
            return value.length >= 1 && value.length <= 255;
          },
          message: "O campo deve ter no máximo 255 caracteres."
        }
      }
    },
    { timestamps: true }
  );

  schema.set("toObject", {
    transform: (doc, ret, options) => {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  });

  schema.set('toObject', {
    virtuals: true,
    versionKey: false,
    transform: (doc, ret) => {
      ret.id = ret._id;
      delete ret._id;
    }
  });

  schema.pre('save', async function (next) {
    if (!this.isNew) return next();

    this._id = await updateCounter(mongooseConnection, "RegistroDoFormulario");
    next();
  });

  return mongooseConnection.model("registrosDoFormulario", schema);
};
