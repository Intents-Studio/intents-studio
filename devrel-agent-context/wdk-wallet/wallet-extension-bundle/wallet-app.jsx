// Host script: lays the 10 wallet screens onto the design canvas.

const POPUP_W = 360;
const POPUP_H = 600;

function WalletDesignCanvas() {
  return (
    <DesignCanvas
      title="BCH Intents — Wallet Extension"
      subtitle="360 × 600 popup · dark, emerald · matches frontend tokens"
    >
      <DCSection
        id="onboarding"
        title="Onboarding"
        subtitle="First-run: welcome → seed → password"
      >
        <DCArtboard id="welcome" label="01 · Welcome" width={POPUP_W} height={POPUP_H}>
          <ScreenWelcome />
        </DCArtboard>
        <DCArtboard id="seed-hidden" label="02a · Seed (hidden)" width={POPUP_W} height={POPUP_H}>
          <ScreenSeed revealed={false} />
        </DCArtboard>
        <DCArtboard id="seed-revealed" label="02b · Seed (revealed)" width={POPUP_W} height={POPUP_H}>
          <ScreenSeed revealed={true} />
        </DCArtboard>
        <DCArtboard id="password" label="03 · Set Password" width={POPUP_W} height={POPUP_H}>
          <ScreenPassword />
        </DCArtboard>
      </DCSection>

      <DCSection
        id="wallet"
        title="Wallet"
        subtitle="Unlock → home → send → receive"
      >
        <DCArtboard id="unlock" label="04 · Unlock" width={POPUP_W} height={POPUP_H}>
          <ScreenUnlock />
        </DCArtboard>
        <DCArtboard id="home" label="05 · Home" width={POPUP_W} height={POPUP_H}>
          <ScreenHome />
        </DCArtboard>
        <DCArtboard id="send" label="06 · Send" width={POPUP_W} height={POPUP_H}>
          <ScreenSend />
        </DCArtboard>
        <DCArtboard id="receive" label="07 · Receive" width={POPUP_W} height={POPUP_H}>
          <ScreenReceive />
        </DCArtboard>
      </DCSection>

      <DCSection
        id="approvals"
        title="Approvals"
        subtitle="Dapp interactions — connect & sign"
      >
        <DCArtboard id="connect" label="08 · Connect Request" width={POPUP_W} height={POPUP_H}>
          <ScreenConnect />
        </DCArtboard>
        <DCArtboard id="sign" label="09 · Sign Transaction" width={POPUP_W} height={POPUP_H}>
          <ScreenSign />
        </DCArtboard>
      </DCSection>

      <DCSection
        id="settings"
        title="Settings"
        subtitle="Network, security, dapps"
      >
        <DCArtboard id="settings" label="10 · Settings" width={POPUP_W} height={POPUP_H}>
          <ScreenSettings />
        </DCArtboard>
      </DCSection>
    </DesignCanvas>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<WalletDesignCanvas />);
