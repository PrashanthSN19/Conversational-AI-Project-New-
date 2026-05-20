"use client";

import { useState } from "react";
import { ArrowLeft, Coins, Check, QrCode, X, CheckCircle2, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { useUser } from "@/app/provider";

const CREDIT_PACKAGES = [
  {
    id: "starter",
    name: "Starter Pack",
    credits: 10,
    price: 29,
    pricePerCredit: 2.9,
    popular: false,
    features: [
      "10 Interview Credits",
      "Perfect for small teams",
      "Valid for 6 months",
      "Email support"
    ]
  },
  {
    id: "professional",
    name: "Professional Pack",
    credits: 25,
    price: 59,
    pricePerCredit: 2.36,
    popular: true,
    features: [
      "25 Interview Credits",
      "Best value for money",
      "Valid for 12 months",
      "Priority email support",
      "Bulk interview creation"
    ]
  },
  {
    id: "enterprise",
    name: "Enterprise Pack",
    credits: 50,
    price: 99,
    pricePerCredit: 1.98,
    popular: false,
    features: [
      "50 Interview Credits",
      "Best price per credit",
      "Valid for 12 months",
      "Priority support",
      "Advanced analytics",
      "Custom integrations"
    ]
  }
];

// UPI details
const UPI_ID = "prashanthpraship56@okicici";
const UPI_NAME = "Prashanth S N";

export default function Billing() {
  const [selectedPackage, setSelectedPackage] = useState(CREDIT_PACKAGES[1]); // Default to professional
  const [loading, setLoading] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const router = useRouter();
  const { user, updateUserCredits } = useUser();

  // Build UPI payment URL and QR
  const getUpiUrl = (pkg) => {
    return `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(UPI_NAME)}&am=${pkg.price}&cu=INR&tn=${encodeURIComponent(`${pkg.name} - ${pkg.credits} Interview Credits`)}`;
  };

  const getQrImageUrl = (pkg) => {
    const upiUrl = getUpiUrl(pkg);
    return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiUrl)}&color=000000&bgcolor=ffffff&margin=10`;
  };

  // Open QR modal on Purchase Credits click
  const handlePurchase = () => {
    setPaymentSuccess(false);
    setShowQRModal(true);
  };

  // Called after user confirms payment
  const handlePaymentConfirm = async () => {
    setLoading(true);
    try {
      const currentCredits = user?.credits || 0;
      const newCredits = currentCredits + selectedPackage.credits;

      const result = await updateUserCredits(newCredits);

      if (result.success) {
        setPaymentSuccess(true);
        toast.success(`Payment successful. ${selectedPackage.credits} credits added to your account.`);
        // Auto close after 3 seconds
        setTimeout(() => {
          setShowQRModal(false);
          setPaymentSuccess(false);
        }, 3000);
      } else {
        toast.error("Failed to update credits. Please try again.");
        console.error("Credit update error:", result.error);
      }
    } catch (error) {
      toast.error("Something went wrong. Please try again.");
      console.error("Payment confirm error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="p-2"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Purchase Interview Credits
            </h1>
            <p className="text-gray-600 mt-1">
              Buy credits to create AI-powered interviews
            </p>
          </div>
        </div>

        {/* Current Credits Display */}
        {user && (
          <Card className="mb-8 max-w-md mx-auto">
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Coins className="w-5 h-5 text-blue-600" />
                  <span className="text-sm text-gray-600">Current Credits</span>
                </div>
                <div className="text-3xl font-bold text-blue-600">
                  {user.credits || 0}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Credit Packages */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {CREDIT_PACKAGES.map((pkg) => (
            <Card
              key={pkg.id}
              className={`relative cursor-pointer transition-all hover:shadow-lg ${selectedPackage.id === pkg.id
                ? 'ring-2 ring-blue-500 border-blue-500'
                : 'hover:border-gray-300'
                }`}
              onClick={() => setSelectedPackage(pkg)}
            >
              {pkg.popular && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-medium">
                    Most Popular
                  </span>
                </div>
              )}

              <CardHeader className="text-center pb-4">
                <CardTitle className="flex items-center justify-center gap-2">
                  <Coins className="w-6 h-6 text-blue-600" />
                  {pkg.name}
                </CardTitle>
                <div className="text-3xl font-bold text-gray-900">
                  ${pkg.price}
                </div>
                <div className="text-sm text-gray-500">
                  ${pkg.pricePerCredit.toFixed(2)} per credit
                </div>
              </CardHeader>

              <CardContent>
                <div className="space-y-3">
                  {pkg.features.map((feature, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-green-500 flex-shrink-0" />
                      <span className="text-sm text-gray-600">{feature}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-6 text-center">
                  <div className="text-2xl font-bold text-blue-600 mb-1">
                    {pkg.credits}
                  </div>
                  <div className="text-sm text-gray-500">
                    Interview Credits
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Purchase Section */}
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle className="text-center">Complete Purchase</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <span className="font-medium">Selected Package:</span>
                <span className="text-blue-600 font-semibold">
                  {selectedPackage.name}
                </span>
              </div>

              <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <span className="font-medium">Credits:</span>
                <span className="text-blue-600 font-semibold">
                  {selectedPackage.credits} credits
                </span>
              </div>

              <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg border border-blue-200">
                <span className="font-bold">Total:</span>
                <span className="text-blue-600 font-bold text-lg">
                  ${selectedPackage.price}
                </span>
              </div>

              <Button
                onClick={handlePurchase}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                <QrCode className="w-4 h-4 mr-2" />
                Purchase {selectedPackage.credits} Credits
              </Button>

              <p className="text-xs text-gray-500 text-center">
                Credits are valid for 12 months from purchase date
              </p>
            </div>
          </CardContent>
        </Card>


      </div>

      {/* ── UPI QR Payment Modal ── */}
      <Dialog open={showQRModal} onOpenChange={(open) => { if (!loading) setShowQRModal(open); }}>
        <DialogContent className="max-w-sm w-full p-0 overflow-hidden rounded-2xl">
          {paymentSuccess ? (
            /* ── Success State ── */
            <div className="flex flex-col items-center justify-center py-12 px-6 text-center bg-white">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <CheckCircle2 className="w-10 h-10 text-green-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Payment Successful!</h2>
              <p className="text-gray-600 text-sm">
                Payment successful. Credits added to your account.
              </p>
              <div className="mt-4 flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-full px-4 py-2">
                <Coins className="w-4 h-4 text-blue-600" />
                <span className="text-blue-700 font-semibold text-sm">
                  +{selectedPackage.credits} credits added
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-4">Closing automatically…</p>
            </div>
          ) : (
            /* ── QR Payment State ── */
            <div className="bg-white">
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4">
                <DialogHeader>
                  <DialogTitle className="text-white text-center text-lg font-semibold">
                    Pay via UPI
                  </DialogTitle>
                </DialogHeader>
                <p className="text-blue-100 text-center text-xs mt-1">
                  Scan and pay using any UPI app
                </p>
              </div>

              {/* Package Summary */}
              <div className="flex items-center justify-between px-6 py-3 bg-blue-50 border-b border-blue-100">
                <div>
                  <p className="text-xs text-gray-500">Package</p>
                  <p className="font-semibold text-gray-800 text-sm">{selectedPackage.name}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Amount</p>
                  <p className="font-bold text-blue-600 text-lg">${selectedPackage.price}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-500">Credits</p>
                  <p className="font-bold text-green-600 text-sm">{selectedPackage.credits} credits</p>
                </div>
              </div>

              {/* QR Code */}
              <div className="flex flex-col items-center px-6 py-5">
                <div className="bg-white rounded-xl shadow-md border border-gray-100 p-3 mb-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getQrImageUrl(selectedPackage)}
                    alt="UPI QR Code"
                    width={220}
                    height={220}
                    className="rounded-lg"
                  />
                </div>

                <div className="text-center mb-1">
                  <p className="text-xs text-gray-500">UPI ID</p>
                  <p className="font-mono text-sm font-semibold text-gray-800 select-all">
                    {UPI_ID}
                  </p>
                </div>

                <p className="text-xs text-gray-400 mt-1">Pay to: <span className="font-medium text-gray-600">{UPI_NAME}</span></p>

                {/* Instructions */}
                <div className="mt-4 w-full bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
                  <p className="text-xs text-amber-800 font-medium mb-1">📱 How to pay:</p>
                  <ol className="text-xs text-amber-700 space-y-0.5 list-decimal list-inside">
                    <li>Open Google Pay, PhonePe, Paytm or any UPI app</li>
                    <li>Scan the QR code above</li>
                    <li>Pay <strong>${selectedPackage.price}</strong> and complete the transaction</li>
                    <li>Click the button below to confirm</li>
                  </ol>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="px-6 pb-6 flex flex-col gap-3">
                <Button
                  onClick={handlePaymentConfirm}
                  disabled={loading}
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Confirming Payment…
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" />
                      I&apos;ve Completed the Payment
                    </span>
                  )}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setShowQRModal(false)}
                  disabled={loading}
                  className="w-full text-gray-500 hover:text-gray-700 text-sm"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}