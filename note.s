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

npm install @jitsi/react-native-sdk --force
node node_modules/@jitsi/react-native-sdk/update_dependencies.js
npm install
npx expo install react-native-chart-kit react-native-svg

npx expo install @react-native-community/netinfo
npx expo install expo-image-picker expo-document-picker
npm install react-select-country-list
npm install laravel-echo pusher-js

npx expo install @react-native-community/netinfo


export default function SingleProductScreen({ route, navigation }) {
  return (
    <SingleProduct
      id={route.params?.id || route.params?.productId}
      navigation={navigation}
    />
  );
}