// export function findableList<T extends Object>(items: T[], idKey: keyof T) {
//     const keys = new Map<string, number>();
//     function push<T>(row: T) {}
//     function update<T>(row: T) {}
//     function remove<T>(id: string) {}
//     function unshift<T>(row: T) {}
//     function on(evt: string, cb: () => any) {}
//     return { push, update, remove, unshift, items, on };
// }

// interface Message {
//     _id: string;
//     text: string;
//     createdAt: Date;
// }

// const list = findableList<Message>([], "_id");
// list.on("update", () => console.log("updated"));
// list.push({ _id: "something" });
