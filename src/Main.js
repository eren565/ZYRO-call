import React, { Component } from 'react';
import { View } from 'react-native';
import Loading from './components/loadingscreen/Loading';

export default class Main extends Component {
  render() {
    return (
      <View className="flex-1 bg-green-100">
        <Loading />
      </View>
    );
  }
}
