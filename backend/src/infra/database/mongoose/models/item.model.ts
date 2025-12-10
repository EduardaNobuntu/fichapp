import mongoose, { Connection } from "mongoose"; 
import { updateCounter } from "./counter.model"; 

export default function defineModel(mongooseConnection: Connection) {  

  if (mongooseConnection.models.item) { 
    return mongooseConnection.models.item; 
  } 

  var schema = new mongoose.Schema( 
    {
      _id: { 
        type: Number, 
        required: false 
      }, 
      codigo: {
          type: Number,
      },
      descricao: {
          type: String,
          maxlength:  255,
        validate: { 
          validator: function(value: string) { 
            return value.length >= 1 && value.length <= 255; 
          }, 
          message: "O campo deve ter no máximo 255 caracteres." 
        } 
      },
      tipoPergunta: {
          type: String,
      },
      obrigatoria: {
          type: Boolean,
      },
      outro: {
          type: Boolean,
      },
        sessao: {type: mongoose.Schema.Types.ObjectId, ref: 'sessao'}, 
        formulario: {type: mongoose.Schema.Types.ObjectId, ref: 'formulario'}, 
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

    this._id = await updateCounter(mongooseConnection, "Item"); 
    next(); 
  }); 

  return mongooseConnection.model("item", schema); 
};
