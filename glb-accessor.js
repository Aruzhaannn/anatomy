export function readGlbAccessor(buffer, meta, start, index, Type, width) {
 const accessor=meta.accessors[index];
 const view=meta.bufferViews[accessor.bufferView];
 const offset=start+(view.byteOffset??0)+(accessor.byteOffset??0);
 const packedSize=Type.BYTES_PER_ELEMENT*width;
 const stride=view.byteStride??packedSize;
 if(stride===packedSize)return new Type(buffer,offset,accessor.count*width);
 const values=new Type(accessor.count*width);
 for(let vertex=0;vertex<accessor.count;vertex++){
  values.set(new Type(buffer,offset+vertex*stride,width),vertex*width);
 }
 return values;
}