const Joi = require('joi');

const schemas = {
  createContact: {
    first_name: Joi.string().max(100),
    last_name: Joi.string().max(100),
    email: Joi.string().email(),
    phone: Joi.string().max(20),
    company: Joi.string().max(200),
  },
  createBooking: {
    name: Joi.string().required().max(200),
    email: Joi.string().email().required(),
    phone: Joi.string().max(20),
    date: Joi.string().isoDate().required(),
    start_time: Joi.string().required(),
    end_time: Joi.string().required(),
    notes: Joi.string().max(1000),
  },
  createOrder: {
    items: Joi.array().items(Joi.object({
      product_id: Joi.number().required(),
      quantity: Joi.number().min(1).required(),
    })).required(),
    shipping_address: Joi.object().required(),
    payment_method: Joi.string().required(),
  },
  createForm: {
    name: Joi.string().required().max(200),
    fields: Joi.array().items(Joi.object({
      name: Joi.string().required(),
      type: Joi.string().required(),
      required: Joi.boolean().default(false),
    })).required(),
  },
  login: {
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  },
  register: {
    email: Joi.string().email().required(),
    password: Joi.string().min(8).required(),
    first_name: Joi.string().max(100),
    last_name: Joi.string().max(100),
  },
  createPage: {
    title: Joi.string().required().max(300),
    slug: Joi.string().pattern(/^[a-z0-9-]+$/),
    description: Joi.string().max(500),
    content: Joi.object(),
    status: Joi.string().valid('draft', 'published', 'archived'),
  },
};

function validate(schemaName, data) {
  const schema = schemas[schemaName];
  if (!schema) return { valid: true, data };
  const { error, value } = schema.validate(data, { abortEarly: false });
  if (error) return { valid: false, errors: error.details.map(d => ({ field: d.path.join('.'), message: d.message })), data };
  return { valid: true, data: value };
}

module.exports = { schemas, validate };
