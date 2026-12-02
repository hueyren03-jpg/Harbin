export const V = {
  dayColors:['#5168cc','#2562af','#276e74','#8261be','#ce6b45','#4868b5','#16819a','#834b72','#668c4a','#b67737','#9a5144'],
  speed:[0.5,1,2],
  zoom:[3,17],
  time:{ intro:5, title:2.4, first:2.5, ordinary:2.2, key:4.2, flight:7, outro:5, transition:0.34 },
  mapHome:{center:[128.72,43.99] as const,zoom:6.86,pitch:19,bearing:0},
} as const;
export const kinds = {
  landmark:{label:'地标',color:'#bf634d'}, nature:{label:'自然',color:'#3f8760'},
  activity:{label:'活动',color:'#477a9a'}, market:{label:'市集',color:'#8b5a91'},
  stay:{label:'住宿',color:'#ad752c'}, transit:{label:'交通',color:'#576b86'}, airport:{label:'机场',color:'#355f83'},
} as const;
