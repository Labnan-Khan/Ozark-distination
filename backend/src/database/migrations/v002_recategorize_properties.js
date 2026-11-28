import mongoose from 'mongoose';

const CATEGORY_COLLECTION = 'propertycategories';
const PROPERTY_COLLECTION = 'properties';
const MIGRATION_COLLECTION = 'migrations';
const MIGRATION_VERSION = 2;
const MIGRATION_NAME = 'recategorize-properties-to-v1-taxonomy';

/** Old codes are retained so existing listings can move without losing history. */
export const CATEGORY_MAPPING = Object.freeze({
  campsite: 'vacation_rental',
  rv_hookup_site: 'vacation_rental',
  house: 'house',
  boat_house: 'vacation_rental',
  venue: 'office',
  condominium: 'apartment'
});

const asArray = (value) => (Array.isArray(value) ? value : []);

function toObjectId(value) {
  if (!value) return null;
  if (value instanceof mongoose.Types.ObjectId) return value;
  try {
    return new mongoose.Types.ObjectId(String(value));
  } catch {
    return null;
  }
}

function attributeValue(attribute) {
  if (attribute?.numberValue !== null && attribute?.numberValue !== undefined) return attribute.numberValue;
  if (attribute?.booleanValue !== null && attribute?.booleanValue !== undefined) return attribute.booleanValue;
  if (attribute?.stringValue) return attribute.stringValue;
  return asArray(attribute?.arrayValue).join(' ');
}

/** Mirrors property.service.buildSearchKeywords so migrated listings stay searchable. */
function buildSearchKeywords(property) {
  const values = [
    property.title,
    property.description,
    ...Object.values(property.address || {}),
    property.categorySnapshot?.code,
    property.categorySnapshot?.name,
    ...asArray(property.attributes).map(attributeValue),
    ...asArray(property.amenitySnapshot).map((amenity) => amenity?.name)
  ];
  const keywords = values
    .flatMap((value) => String(value ?? '').toLowerCase().match(/[a-z0-9]+/g) || []);
  return [...new Set(keywords)].slice(0, 250);
}

async function loadCategories(db) {
  const codes = [...Object.keys(CATEGORY_MAPPING), ...new Set(Object.values(CATEGORY_MAPPING))];
  const docs = await db.collection(CATEGORY_COLLECTION).find({ code: { $in: codes } }).toArray();
  const byCode = new Map(docs.map((doc) => [doc.code, doc]));

  for (const code of new Set(Object.values(CATEGORY_MAPPING))) {
    if (!byCode.has(code)) {
      throw new Error(`Missing category "${code}". Run npm run seed before migration ${MIGRATION_VERSION}.`);
    }
  }
  return byCode;
}

function findOldCode(property, byCode, oldCodes) {
  const snapshotCode = property.categorySnapshot?.code;
  if (CATEGORY_MAPPING[snapshotCode]) return snapshotCode;

  const categoryId = property.categoryId ? String(property.categoryId) : null;
  return oldCodes.find((code) => {
    const doc = byCode.get(code);
    return doc && String(doc._id) === categoryId;
  }) || null;
}

function nextSnapshot(property, category) {
  return {
    ...(property.categorySnapshot || {}),
    code: category.code,
    name: category.name,
    group: category.group,
    attributeSchemaVersion: category.attributeSchemaVersion || 1
  };
}

export const recategorizePropertiesMigration = Object.freeze({
  version: MIGRATION_VERSION,
  name: MIGRATION_NAME,
  description: 'Move existing listings from the old taxonomy to Apartments, Houses, Offices, and Vacation rentals.',

  async up({ db, dryRun }) {
    const byCode = await loadCategories(db);
    const oldCodes = Object.keys(CATEGORY_MAPPING);
    const oldIds = oldCodes.map((code) => toObjectId(byCode.get(code)?._id)).filter(Boolean);
    const properties = await db.collection(PROPERTY_COLLECTION).find({
      $or: [
        { categoryId: { $in: oldIds } },
        { 'categorySnapshot.code': { $in: oldCodes } }
      ]
    }).toArray();

    const changes = [];
    for (const property of properties) {
      const oldCode = findOldCode(property, byCode, oldCodes);
      if (!oldCode) continue;

      const target = byCode.get(CATEGORY_MAPPING[oldCode]);
      const previous = {
        categoryId: property.categoryId ? String(property.categoryId) : null,
        categorySnapshot: property.categorySnapshot || null,
        searchKeywords: asArray(property.searchKeywords)
      };
      const updated = {
        ...property,
        categoryId: target._id,
        categorySnapshot: nextSnapshot(property, target)
      };
      const update = {
        $set: {
          categoryId: target._id,
          categorySnapshot: updated.categorySnapshot,
          searchKeywords: buildSearchKeywords(updated)
        }
      };

      if (!dryRun) {
        await db.collection(PROPERTY_COLLECTION).updateOne({ _id: property._id }, update);
      }
      changes.push({
        propertyId: String(property._id),
        from: oldCode,
        to: target.code,
        previous
      });
    }

    return { updated: changes.length, changes };
  },

  async down({ db, dryRun }) {
    const record = await db.collection(MIGRATION_COLLECTION).findOne({
      version: MIGRATION_VERSION,
      name: MIGRATION_NAME
    });
    const changes = asArray(record?.report?.changes);
    let restored = 0;

    for (const change of changes) {
      const id = toObjectId(change.propertyId);
      if (!id) continue;
      const property = await db.collection(PROPERTY_COLLECTION).findOne({ _id: id });
      if (!property) continue;

      const previous = change.previous || {};
      const reverted = {
        ...property,
        categoryId: toObjectId(previous.categoryId),
        categorySnapshot: previous.categorySnapshot || null
      };
      const update = {
        $set: {
          categoryId: reverted.categoryId,
          categorySnapshot: reverted.categorySnapshot,
          searchKeywords: buildSearchKeywords(reverted)
        }
      };

      if (!dryRun) {
        await db.collection(PROPERTY_COLLECTION).updateOne({ _id: id }, update);
      }
      restored += 1;
    }

    return { restored };
  }
});
