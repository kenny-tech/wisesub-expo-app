import AsyncStorage from '@react-native-async-storage/async-storage';
import { createStackNavigator } from '@react-navigation/stack';
import React, { useEffect, useState } from 'react';
import { RootStackParamList } from './types';

import AccountVerification from '../screens/AccountVerification';
import ForgotPassword from '../screens/auth/ForgotPassword';
import ResetPassword from '../screens/auth/ResetPassword';
import Signin from '../screens/auth/Signin';
import Signup from '../screens/auth/Signup';
import Verification from '../screens/auth/Verification';
import Airtime from '../screens/bill/Airtime';
import CableTv from '../screens/bill/CableTv';
import Data from '../screens/bill/Data';
import Education from '../screens/bill/Education';
import Electricity from '../screens/bill/Electricity';
import WAECPurchase from '../screens/bill/WAECPurchase';
import ChangePassword from '../screens/ChangePassword';
import ChangePin from '../screens/ChangePin';
import ConfirmPurchase from '../screens/ConfirmPurchase';
import DeleteAccount from '../screens/DeleteAccount';
import BankTransferDetails from '../screens/fund/BankTransferDetails';
import FundAmount from '../screens/FundAmount';
import Notification from '../screens/Notification';
import OneTimeAccounts from '../screens/OneTimeAccounts';
import ProfileInfo from '../screens/ProfileInfo';
import Referral from '../screens/Referral';
import Support from '../screens/Support';
import TransactionDetail from '../screens/TransactionDetail';
import VerifyBvn from '../screens/VerifyBvn';
import VerifyNin from '../screens/VerifyNin';
import Welcome from '../screens/Welcome';

import TabNavigator from './TabNavigator';

import { getOtpParams } from '../utils/otpStorage';

const Stack = createStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const [initialRoute, setInitialRoute] = useState<keyof RootStackParamList | null>(null);
  const [initialParams, setInitialParams] = useState<any>(null);

  useEffect(() => {
    checkInitialRoute();
  }, []);

  const checkInitialRoute = async () => {
    try {
      // First check for existing OTP flow
      const otpParams = await getOtpParams();
      if (otpParams) {
        setInitialRoute('Verification');
        setInitialParams(otpParams); // pass email, name, otpType
        return;
      }

      // Otherwise check for saved email (logged in user)
      const savedEmail = await AsyncStorage.getItem('userEmail');
      if (savedEmail) {
        setInitialRoute('Signin');
      } else {
        setInitialRoute('Welcome');
      }
    } catch (error) {
      console.log('Error checking initial route:', error);
      setInitialRoute('Welcome');
    }
  };

  if (initialRoute === null) {
    return null; // Or a loading screen
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName={initialRoute}>
      <Stack.Screen name="Welcome" component={Welcome} />
      <Stack.Screen name="Signin" component={Signin} />
      <Stack.Screen name="Signup" component={Signup} />
      <Stack.Screen name="Airtime" component={Airtime} />
      <Stack.Screen name="Data" component={Data} />
      <Stack.Screen name="CableTv" component={CableTv} />
      <Stack.Screen name="Electricity" component={Electricity} />
      <Stack.Screen name="Referral" component={Referral} />
      <Stack.Screen name="ProfileInfo" component={ProfileInfo} />
      <Stack.Screen name="ChangePassword" component={ChangePassword} />
      <Stack.Screen name="Support" component={Support} />
      <Stack.Screen name="FundAmount" component={FundAmount} />
      <Stack.Screen name="DeleteAccount" component={DeleteAccount} />
      <Stack.Screen name="ForgotPassword" component={ForgotPassword} />
      <Stack.Screen name="ResetPassword" component={ResetPassword} />
      <Stack.Screen name="Verification" component={Verification} initialParams={initialParams} />
      <Stack.Screen name="TransactionDetail" component={TransactionDetail} />
      <Stack.Screen name="BankTransferDetails" component={BankTransferDetails} />
      <Stack.Screen name="Notification" component={Notification} />
      <Stack.Screen name="ConfirmPurchase" component={ConfirmPurchase} />
      <Stack.Screen name="ChangePin" component={ChangePin} />
      <Stack.Screen name="Education" component={Education} />
      <Stack.Screen name="WAECPurchase" component={WAECPurchase} />
      <Stack.Screen name="AccountVerification" component={AccountVerification} options={{ headerShown: false }} />
      <Stack.Screen name="VerifyBvn" component={VerifyBvn} options={{ headerShown: false }} />
      <Stack.Screen name="VerifyNin" component={VerifyNin} options={{ headerShown: false }} />
      <Stack.Screen name="OneTimeAccounts" component={OneTimeAccounts} options={{ headerShown: false }} />
      <Stack.Screen name="Tabs" component={TabNavigator} />
    </Stack.Navigator>
  );
}
