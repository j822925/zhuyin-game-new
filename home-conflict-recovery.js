// Only used at startup, before the game has installed any save handlers.
// A conflict is never an instruction to overwrite the latest cloud revision.
// Leave the unaccepted operation on this device, scoped to its original key.
// Never send this record to cloud storage, retry its debit or combine wallets.
export function keepPendingLocally(storage,key,expected,nonce){
 if(!expected||storage.getItem(key)!==expected)return false;
 const journal=JSON.parse(expected);
 if(!journal?.dirty||!journal.state||!Number.isSafeInteger(journal.revision))return false;
 const held=key+':conflict:'+journal.revision+':'+nonce;
 if(storage.getItem(held)!=null)return false;
 storage.setItem(held,expected);
 if(storage.getItem(held)!==expected||storage.getItem(key)!==expected)return false;
 storage.removeItem(key);
 return storage.getItem(key)==null;
}
