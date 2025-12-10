import mongoose, { Connection } from "mongoose"; 
import { updateCounter } from "./counter.model"; 

export default function defineModel(mongooseConnection: Connection) {  

  if (mongooseConnection.models.sessao) { 
    return mongooseConnection.models.sessao; 
  } 

  var schema = new mongoose.Schema( 
    {
      _id: { 
        type: Number, 
        required: false 
      }, 
      codigoSessao: {
          type: Number,
      },
      tituloSessao: {
          type: String,
          maxlength:  255,
        validate: { 
          validator: function(value: string) { 
            return value.length >= 1 && value.length <= 255; 
          }, 
          message: "O campo deve ter no máximo 255 caracteres." 
        } 
      },
      Formulario: {
          type: Number,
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

    this._id = await updateCounter(mongooseConnection, "Sessao"); 
    next(); 
  }); 

  return mongooseConnection.model("sessao", schema); 
};
