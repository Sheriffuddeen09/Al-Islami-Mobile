change this to react native  and use tailwind

* Form 
* Report
* Assignment
* Api
* chatbox
* chatcomponent
* community
* online
* advertisement
* exam
* job
* layout
* live
* meeting
* notification
* about 
* author
* contact
* friend
* homecomponent 
* mentor
* notification 
* post
* privacy
* reel 
* sakes
* route
* services


export default function SingleProductScreen({ route, navigation }) {
  return (
    <SingleProduct
      id={route.params?.id || route.params?.productId}
      navigation={navigation}
    />
  );
}