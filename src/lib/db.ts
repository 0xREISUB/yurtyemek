import "server-only";
import { MongoClient, type Db, type ObjectId, type Binary } from "mongodb";
import type { Category, Meal } from "./menu";

const uri = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017";
const dbName = process.env.MONGODB_DB ?? "yurt_yemek";

const g = globalThis as unknown as { __mongo?: MongoClient; __indexes?: Promise<unknown> };
const client = (g.__mongo ??= new MongoClient(uri));
export const db: Db = client.db(dbName);

export type MenuItemDoc = { category: Category; name: string; gram: string | null };

export type MenuRecord = {
  _id?: ObjectId;
  date: string;
  meal: Meal;
  items: MenuItemDoc[];
  kcal: string | null;
  uploadId: ObjectId | null;
  updatedBy: string;
  updatedByName: string | null;
  updatedAt: Date;
};

export type UploadRecord = {
  _id?: ObjectId;
  userId: string;
  userName: string | null;
  hash: string;
  mime: string;
  image: Binary;
  status: "parsed" | "rejected" | "applied" | "error";
  /** Model fotoğrafın yemek listesi olmadığını söyledi (kötüye kullanım sayacı için). */
  notMenu?: boolean;
  reason: string | null;
  parsed: unknown;
  createdAt: Date;
};

export type CommentRecord = {
  _id?: ObjectId;
  date: string;
  meal: Meal;
  userId: string;
  userName: string;
  userImage: string | null;
  text: string;
  createdAt: Date;
};

export type RatingRecord = {
  _id?: ObjectId;
  date: string;
  meal: Meal;
  userId: string;
  value: number;
  updatedAt: Date;
};

export const menus = () => db.collection<MenuRecord>("menus");
export const menuHistory = () => db.collection("menu_history");
export const uploads = () => db.collection<UploadRecord>("uploads");
export const comments = () => db.collection<CommentRecord>("comments");
export const ratings = () => db.collection<RatingRecord>("ratings");

/** İndeksleri süreç başına bir kez oluşturur. */
export function ensureIndexes() {
  return (g.__indexes ??= Promise.all([
    menus().createIndex({ date: 1, meal: 1 }, { unique: true }),
    uploads().createIndex({ userId: 1, createdAt: -1 }),
    uploads().createIndex({ hash: 1 }),
    uploads().createIndex({ createdAt: -1 }),
    comments().createIndex({ date: 1, meal: 1, createdAt: -1 }),
    comments().createIndex({ userId: 1, createdAt: -1 }),
    ratings().createIndex({ date: 1, meal: 1, userId: 1 }, { unique: true }),
    ratings().createIndex({ userId: 1 }),
    db.collection("user").createIndex(
      { usernameLower: 1 },
      { unique: true, partialFilterExpression: { usernameLower: { $type: "string" } } },
    ),
  ]).catch((e) => {
    g.__indexes = undefined;
    throw e;
  }));
}
