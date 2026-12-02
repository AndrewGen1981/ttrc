// *** Додаткові інструменти для роботи з Моделями мангуста


// Технічні поля схеми, які не включаються при автозаповненнях, генерації об*єктів по схемах і т.д.
const STANDARD_SCHEMA_FIELDS_TO_EXCLUDE = ['_id', '__v', 'createdAt', 'updatedAt']


// 🔥 Повертає масив ключів Моделі по схемі schema
function extractSchemaFields(schemaOrModel, exclude = STANDARD_SCHEMA_FIELDS_TO_EXCLUDE) {
    const schema = schemaOrModel?.schema || schemaOrModel     // Можна передавати Модель або Схему
    const tree = schema?.tree

    if (!tree || typeof tree !== 'object') return []

    return Object.keys(tree).filter(key => !exclude.includes(key))
}


// Приводить сире значення (найчастіше — рядок з HTML-форми) до типу,
// який очікує конкретне поле схеми. Без цього, наприклад, <input type="radio" value="true">
// прийде на сервер як рядок "true", а не boolean true.
// 🧠 Свідомо НЕ чіпає ObjectId/Array/Mixed/Date — Mongoose сам коректно кастує
// їх при $set/save, а ручна коерсія радше зашкодить на цих полях, ніж допоможе.
function coerceToSchemaType(schema, fieldName, rawValue) {
    const path = schema?.path?.(fieldName)
    if (!path) return rawValue

    switch (path.instance) {
        case "Boolean":
            return rawValue === true || rawValue === "true"
        case "Number":
            return rawValue === "" ? rawValue : Number(rawValue)
        default:
            return rawValue
    }
}


// Повертає об*єкт готовий до збереження в базу, відкидає зайві поля,
// і приводить значення до типів, очікуваних схемою (див. coerceToSchemaType)
function fulfillPerSchema(obj = {}, modelOrSchema) {
    if (typeof obj !== 'object' || obj === null) return {}

    const schema = modelOrSchema?.schema || modelOrSchema     // Можна передавати Модель або Схему
    const schemaFields = extractSchemaFields(schema)

    return Object.entries(obj).reduce((acc, [k, v]) => {
        if (schemaFields.includes(k) && v != null) {
            acc[k] = coerceToSchemaType(schema, k, v)
        }
        return acc
    }, {})
}


// Повертає копію body (🧠 body не мутує) очищену від FIELDS_TO_EXCLUDE полів та порожніх строк
// порожні строки, нулі і т.д. можна прибирати опційно, але для цього потрібно створити options
function cleanBodyCopy(body = {}, FIELDS_TO_EXCLUDE = []) {
    return Object.entries(body).reduce((acc, [key, value]) => {
        if (FIELDS_TO_EXCLUDE.includes(key)) return acc
        if (typeof value === "string" && value.trim() === "") return acc

        acc[key] = value
        return acc
    }, {})
}


// Варіант попередньої функції, повертає тільки відповідно полям схеми (🧠 body не мутує)
function cleanBodyCopyWithModel(body = {}, schemaOrModel, CUSTOM_FIELDS_TO_EXCLUDE = []) {
    const okFields = extractSchemaFields(schemaOrModel, [ ...STANDARD_SCHEMA_FIELDS_TO_EXCLUDE, ...CUSTOM_FIELDS_TO_EXCLUDE ])
    const notOkFields = Object.keys(body).filter(key => !okFields.includes(key))
    return cleanBodyCopy(body, notOkFields)
}


module.exports = {
    extractSchemaFields,
    fulfillPerSchema,
    coerceToSchemaType,

    cleanBodyCopy,
    cleanBodyCopyWithModel,
}